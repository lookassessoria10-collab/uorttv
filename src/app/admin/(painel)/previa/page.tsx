"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import type { Orientation } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Empty, Field, PageHeader, Pill, Section, Select } from "@/components/admin/ui";
import { PieceThumb, TvFrame } from "@/components/admin/previews";
import { TvPlayer, type PlayerHandle, type PlayerStatus } from "@/components/player/TvPlayer";
import { buildManifest } from "@/lib/manifest";
import { adminMediaUrl } from "@/lib/media-url";
import { buildSequence, formatDuration, sequenceDuration } from "@/lib/engine/schedule";
import { cn } from "@/lib/utils";

function PreviaInner() {
  const { working, published } = useAdmin();
  const params = useSearchParams();
  const [screenId, setScreenId] = useState(params.get("tela") ?? working.screens[0]?.id ?? "");
  const [source, setSource] = useState<"rascunho" | "publicado">(params.get("fonte") === "publicado" ? "publicado" : "rascunho");
  const [orientationOverride, setOrientationOverride] = useState<"" | Orientation>("");
  const [simDate, setSimDate] = useState(params.get("data") ?? "");
  const [frame, setFrame] = useState(true);
  const [size, setSize] = useState<"p" | "m" | "g">("m");
  const [paused, setPaused] = useState(false);
  const [tab, setTab] = useState<"tv" | "folha">("tv");
  const [status, setStatus] = useState<PlayerStatus | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const player = useRef<PlayerHandle>(null);

  const data = source === "rascunho" ? working : published?.data;
  const screen = data?.screens.find((s) => s.id === screenId) ?? data?.screens[0];
  const simulated = simDate ? new Date(`${simDate}:00-03:00`) : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const clockOffset = useMemo(() => (simDate ? new Date(`${simDate}:00-03:00`).getTime() - Date.now() : 0), [simDate]);
  const now = useMemo(() => (clockOffset ? () => new Date(Date.now() + clockOffset) : undefined), [clockOffset]);

  const manifest = useMemo(() => {
    if (!data || !screen) return null;
    return buildManifest(data, screen, {
      kind: source === "rascunho" ? "draft" : "published",
      version: source === "rascunho" ? 0 : published?.version ?? 0,
      versionId: source,
      mediaUrl: adminMediaUrl,
      orientation: orientationOverride || undefined,
    });
  }, [data, screen, source, orientationOverride, published?.version]);

  const orientation = manifest?.screen.orientation ?? "horizontal";
  const sequence = useMemo(() => (manifest ? buildSequence(manifest, now ? now() : new Date()) : []), [manifest, now]);
  const total = sequenceDuration(sequence);

  useEffect(() => {
    const t = setInterval(() => {
      if (status && !status.paused) setElapsed(Math.min(status.durationSec, (Date.now() - status.startedAt) / 1000));
    }, 250);
    return () => clearInterval(t);
  }, [status]);

  if (!data || !screen || !manifest) return <Empty title="Nenhuma tela para pré-visualizar" />;

  const widths = orientation === "horizontal" ? { p: "max-w-[640px]", m: "max-w-[960px]", g: "max-w-none" } : { p: "max-w-[260px]", m: "max-w-[380px]", g: "max-w-[520px]" };
  const playerKey = `${source}-${screen.id}-${orientation}-${simDate}`;
  const current = status?.entry ? manifest.pieces[status.entry.pieceId] : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pré-visualização"
        subtitle="Simula as TVs com o mesmo mecanismo de renderização do player público, inclusive campanhas por data."
        actions={
          <a className="btn btn-ghost" href={source === "rascunho" ? `/tv/${screen.slug}?draft=1` : `/tv/${screen.slug}`} target="_blank" rel="noreferrer">
            <ExternalLink size={16} /> Abrir em nova aba
          </a>
        }
      />
      <Section>
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Field label="TV">
            <Select value={screen.id} onChange={(e) => setScreenId(e.target.value)} options={data.screens.map((s) => ({ value: s.id, label: s.name }))} />
          </Field>
          <Field label="Conteúdo">
            <Select
              value={source}
              onChange={(e) => setSource(e.target.value as typeof source)}
              options={[
                { value: "rascunho", label: "Rascunho (não publicado)" },
                { value: "publicado", label: "Versão publicada" },
              ]}
            />
          </Field>
          <Field label="Orientação">
            <Select
              value={orientationOverride}
              onChange={(e) => setOrientationOverride(e.target.value as typeof orientationOverride)}
              options={[
                { value: "", label: `Da tela (${screen.orientation === "horizontal" ? "16:9" : "9:16"})` },
                { value: "horizontal", label: "Forçar horizontal 16:9" },
                { value: "vertical", label: "Forçar vertical 9:16" },
              ]}
            />
          </Field>
          <Field label="Simular data e hora" hint="Vazio = agora (fuso America/Bahia)">
            <input type="datetime-local" className="input" value={simDate} onChange={(e) => setSimDate(e.target.value)} />
          </Field>
          <Field label="Escala">
            <Select
              value={size}
              onChange={(e) => setSize(e.target.value as typeof size)}
              options={[
                { value: "p", label: "Pequena" },
                { value: "m", label: "Média" },
                { value: "g", label: "Grande" },
              ]}
            />
          </Field>
          <Field label="Apresentação">
            <Select
              value={frame ? "moldura" : "sem"}
              onChange={(e) => setFrame(e.target.value === "moldura")}
              options={[
                { value: "moldura", label: "Com moldura de TV" },
                { value: "sem", label: "Sem moldura" },
              ]}
            />
          </Field>
        </div>
      </Section>

      <div className="flex gap-1 rounded-2xl bg-white p-1 ring-1 ring-line sm:w-fit">
        {(["tv", "folha"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("rounded-xl px-4 py-2 text-[14px] font-semibold", tab === t ? "bg-deep text-white" : "text-muted hover:bg-mist")}>
            {t === "tv" ? "Reprodução" : "Folha de contato (estática)"}
          </button>
        ))}
      </div>

      {tab === "tv" ? (
        <div className="grid gap-6 2xl:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <div className={cn("mx-auto w-full", widths[size])}>
              {frame ? (
                <TvFrame orientation={orientation}>
                  <TvPlayer key={playerKey} ref={player} manifest={manifest} paused={paused} now={now} adoptImmediately onStatus={setStatus} />
                </TvFrame>
              ) : (
                <TvFrame orientation={orientation} bare>
                  <TvPlayer key={playerKey} ref={player} manifest={manifest} paused={paused} now={now} adoptImmediately onStatus={setStatus} fit="cover" />
                </TvFrame>
              )}
            </div>
            <div className="card mx-auto flex max-w-[960px] flex-wrap items-center gap-3 p-3">
              <button className="icon-btn" onClick={() => player.current?.restart()} title="Reiniciar">
                <RotateCcw size={18} />
              </button>
              <button className="icon-btn" onClick={() => player.current?.prev()} title="Voltar">
                <SkipBack size={18} />
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => setPaused((p) => !p)}>
                {paused ? <Play size={15} /> : <Pause size={15} />} {paused ? "Reproduzir" : "Pausar"}
              </button>
              <button className="icon-btn" onClick={() => player.current?.next()} title="Avançar">
                <SkipForward size={18} />
              </button>
              <div className="min-w-[180px] flex-1">
                <p className="truncate text-[13.5px] font-semibold">
                  {status?.contingency ? "Tela de contingência" : current ? `${(status?.index ?? 0) + 1}/${status?.total} · ${current.name}` : "Carregando…"}
                </p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist">
                  <div className="h-full rounded-full bg-teal transition-[width] duration-200" style={{ width: `${status ? (elapsed / status.durationSec) * 100 : 0}%` }} />
                </div>
              </div>
              <span className="text-[12.5px] tabular-nums text-muted">
                {elapsed.toFixed(0)} / {status?.durationSec ?? 0} s · ciclo {formatDuration(total)}
              </span>
            </div>
            {manifest.warnings.length > 0 && (
              <div className="mx-auto max-w-[960px] rounded-2xl bg-warn-soft p-3 text-[13px] text-warn">
                {manifest.warnings.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}
          </div>
          <Section title="Sequência do ciclo" description={simulated ? `Simulando ${simulated.toLocaleString("pt-BR", { timeZone: "America/Bahia" })}` : "Agora"}>
            <ol className="max-h-[560px] space-y-1 overflow-y-auto pr-1">
              {(status?.sequence ?? sequence).map((e, i) => {
                const p = manifest.pieces[e.pieceId];
                return (
                  <li key={e.key}>
                    <button
                      onClick={() => player.current?.goTo(i)}
                      className={cn("flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[13px]", status?.index === i ? "bg-deep text-white" : "hover:bg-mist")}
                    >
                      <span className="w-5 text-right text-[11.5px] opacity-70">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{p?.name}</span>
                      {e.campaignId && <Pill tone="info">Campanha</Pill>}
                      <span className="text-[11.5px] opacity-70">{e.durationSec}s</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {manifest.campaigns.length > 0 && (
              <div className="mt-3 border-t border-line pt-3 text-[12.5px] text-muted">
                {manifest.campaigns.map((c) => (
                  <p key={c.id}>
                    {c.name}: {c.startDate} a {c.endDate}
                    {sequence.some((e) => e.campaignId === c.id) ? " · ativa nesta data" : " · fora do período"}
                  </p>
                ))}
              </div>
            )}
          </Section>
        </div>
      ) : (
        <div className={cn("grid gap-4", orientation === "horizontal" ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-2 sm:grid-cols-4 xl:grid-cols-6")}>
          {sequence.map((e, i) => {
            const p = data.pieces.find((x) => x.id === e.pieceId);
            if (!p) return null;
            return (
              <div key={e.key}>
                <PieceThumb piece={p} data={data} orientation={orientation} />
                <p className="mt-1.5 truncate text-[12.5px] font-medium">
                  {i + 1}. {p.name} · {e.durationSec}s
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PreviaPage() {
  return (
    <Suspense>
      <PreviaInner />
    </Suspense>
  );
}
