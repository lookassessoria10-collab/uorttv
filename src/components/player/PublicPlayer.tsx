"use client";
/**
 * Casca do player público (/tv/[tela]).
 *
 * - Busca periodicamente o manifesto publicado; ao detectar nova versão, pré-carrega as mídias
 *   e entrega ao motor, que só a adota no reinício do ciclo.
 * - Guarda a última programação válida (localStorage + Service Worker) para funcionar sem internet.
 * - Recarrega a página uma vez por dia (horário configurável), somente se o servidor responder.
 * - Protege contra loops de erro: no máximo 3 recarregamentos automáticos por hora.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayerManifest } from "@/types";
import { TvPlayer } from "./TvPlayer";
import { StaticRender } from "./m";
import { Stage } from "./Stage";
import { Contingency } from "./Contingency";
import { preloadAll } from "@/lib/engine/preload";
import { zonedParts } from "@/lib/time";

const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, v: string) {
    try {
      localStorage.setItem(key, v);
    } catch {
      /* armazenamento cheio ou bloqueado: segue sem cache local */
    }
  },
};

function safeReload(reason: string) {
  const key = "uorttv:reloads";
  const now = Date.now();
  let list: number[] = [];
  try {
    list = JSON.parse(store.get(key) || "[]").filter((t: number) => now - t < 3_600_000);
  } catch {
    list = [];
  }
  if (list.length >= 3) return false;
  list.push(now);
  store.set(key, JSON.stringify(list));
  console.info("[UORT TV] recarregando:", reason);
  window.location.reload();
  return true;
}

export function PublicPlayer({
  slug,
  initial,
  draft = false,
  still = false,
  pinned = false,
}: {
  slug: string;
  initial: PlayerManifest | null;
  draft?: boolean;
  still?: boolean;
  /** Exibição fixa de uma peça (diagnóstico): não busca novas versões. */
  pinned?: boolean;
}) {
  const cacheKey = `uorttv:manifest:${slug}`;
  const [manifest, setManifest] = useState<PlayerManifest | null>(() => initial);
  const currentRef = useRef<PlayerManifest | null>(initial);
  const [offline, setOffline] = useState(false);

  // Sem manifesto do servidor (sem internet no primeiro carregamento): usa a cópia local.
  useEffect(() => {
    if (manifest || draft) return;
    const cached = store.get(cacheKey);
    if (cached) {
      try {
        const m = JSON.parse(cached) as PlayerManifest;
        currentRef.current = m;
        setManifest(m);
      } catch {
        /* cópia corrompida */
      }
    }
  }, [cacheKey, manifest, draft]);

  // Guarda a última programação válida.
  useEffect(() => {
    if (manifest && !draft && manifest.kind === "published") store.set(cacheKey, JSON.stringify(manifest));
  }, [manifest, cacheKey, draft]);

  const endpoint = draft ? `/api/admin/preview-manifest?screen=${encodeURIComponent(slug)}` : `/api/tv/${encodeURIComponent(slug)}`;

  const check = useCallback(async () => {
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const next = (await res.json()) as PlayerManifest;
      setOffline(false);
      const cur = currentRef.current;
      if (!cur || next.versionId !== cur.versionId || (draft && next.generatedAt !== cur.generatedAt)) {
        // Garante que as mídias da nova versão estejam disponíveis antes de entregá-la ao motor.
        await preloadAll(next.assets.slice(0, 40), 30_000);
        if (!draft && "serviceWorker" in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: "precache", urls: next.assets, version: next.versionId });
        }
        currentRef.current = next;
        setManifest(next);
      }
    } catch {
      setOffline(true);
    }
  }, [endpoint, draft]);

  // Verificação periódica de nova versão publicada.
  useEffect(() => {
    if (pinned) return;
    const interval = Math.max(30, manifest?.screen.refreshIntervalSec ?? 120) * 1000;
    const first = setTimeout(check, manifest ? interval : 1000);
    const t = setInterval(check, manifest ? interval : 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [check, manifest?.screen.refreshIntervalSec, manifest, pinned]);

  // Service Worker: cache das mídias publicadas e da última programação.
  useEffect(() => {
    if (draft || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // Em desenvolvimento os arquivos não têm hash no nome: o cache atrapalharia as alterações.
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const m = currentRef.current;
        if (m) reg.active?.postMessage({ type: "precache", urls: m.assets, version: m.versionId });
      })
      .catch(() => {
        /* navegador sem suporte: o player funciona normalmente, só sem cache offline */
      });
  }, [draft]);

  // Recarregamento diário controlado e proteção contra erros em série.
  useEffect(() => {
    if (draft) return;
    const hour = manifest?.screen.playback.dailyReloadHour ?? 4;
    const startedAt = Date.now();
    const t = setInterval(async () => {
      if (hour < 0 || Date.now() - startedAt < 3_600_000) return;
      const z = zonedParts(new Date(), manifest?.timezone ?? "America/Bahia");
      if (z.hour !== hour) return;
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (res.ok) safeReload("recarregamento diário");
      } catch {
        /* sem conexão: mantém a reprodução atual */
      }
    }, 60_000);
    let errors: number[] = [];
    const onError = () => {
      const now = Date.now();
      errors = errors.filter((x) => now - x < 600_000);
      errors.push(now);
      if (errors.length > 25) safeReload("muitos erros em sequência");
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onError);
    return () => {
      clearInterval(t);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onError);
    };
  }, [draft, manifest?.screen.playback.dailyReloadHour, manifest?.timezone]);

  // Mantém a tela ligada quando o navegador permite (Wake Lock).
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    const request = () => nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => undefined);
    request();
    const onVis = () => document.visibilityState === "visible" && request();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => undefined);
    };
  }, []);

  // Tela cheia ao primeiro toque/tecla (os navegadores exigem um gesto do usuário).
  useEffect(() => {
    const go = () => {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => undefined);
    };
    window.addEventListener("pointerdown", go);
    window.addEventListener("keydown", go);
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
    };
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0B252C", cursor: "none", overflow: "hidden" }} data-offline={offline || undefined}>
      {manifest && manifest.screen.status !== "ativa" ? (
        // Tela em manutenção ou inativa: mantém a tela institucional, nunca uma tela preta.
        <Stage W={manifest.screen.orientation === "vertical" ? 1080 : 1920} H={manifest.screen.orientation === "vertical" ? 1920 : 1080} rotation={manifest.screen.playback.rotation}>
          <Contingency ctx={manifest.context} orientation={manifest.screen.orientation} W={manifest.screen.orientation === "vertical" ? 1080 : 1920} H={manifest.screen.orientation === "vertical" ? 1920 : 1080} />
        </Stage>
      ) : manifest ? (
        <StaticRender.Provider value={still}>
          <TvPlayer manifest={manifest} adoptImmediately={draft} />
        </StaticRender.Provider>
      ) : (
        <Stage W={1920} H={1080}>
          <Contingency orientation="horizontal" W={1920} H={1080} />
        </Stage>
      )}
      {draft && (
        <div style={{ position: "fixed", top: 12, left: 12, padding: "6px 12px", borderRadius: 99, background: "rgba(201,138,0,.9)", color: "#fff", font: "600 13px system-ui", zIndex: 10 }}>
          RASCUNHO · prévia administrativa
        </div>
      )}
    </div>
  );
}
