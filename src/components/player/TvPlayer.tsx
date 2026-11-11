"use client";
/**
 * Motor de reprodução da UORT TV.
 *
 * - Reproduz a sequência do ciclo atual em loop infinito, sem interação.
 * - Pré-carrega a próxima peça; se uma mídia falhar, pula para a próxima peça válida.
 * - Uma nova versão do manifesto só é adotada no reinício do ciclo (nunca no meio de uma peça).
 * - Se nenhuma peça puder ser exibida, mostra a tela institucional de contingência e tenta de novo depois.
 * - Mantém no máximo duas peças montadas (a que sai e a que entra) para limitar o consumo de memória.
 *
 * O mesmo componente é usado no player público e na pré-visualização do painel.
 */
import { AnimatePresence, motion } from "motion/react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { PlayerManifest } from "@/types";
import { buildSequence, type SequenceEntry } from "@/lib/engine/schedule";
import { preloadAll } from "@/lib/engine/preload";
import { Stage } from "./Stage";
import { Slide } from "./Slide";
import { Contingency } from "./Contingency";

export interface PlayerStatus {
  index: number;
  total: number;
  entry?: SequenceEntry;
  sequence: SequenceEntry[];
  startedAt: number;
  durationSec: number;
  paused: boolean;
  contingency: boolean;
  version: number;
  cycle: number;
}

export interface PlayerHandle {
  next(): void;
  prev(): void;
  restart(): void;
  goTo(index: number): void;
}

interface Props {
  manifest: PlayerManifest;
  paused?: boolean;
  /** Relógio usado para avaliar campanhas e regras de horário (a prévia pode simular datas). */
  now?: () => Date;
  /** Prévia: aplica mudanças do manifesto imediatamente. Player público: só no reinício do ciclo. */
  adoptImmediately?: boolean;
  onStatus?: (s: PlayerStatus) => void;
  onCycle?: (cycle: number) => void;
  /** Força o enquadramento (a prévia sem moldura preenche a área disponível). */
  fit?: "contain" | "cover";
}

interface State {
  manifest: PlayerManifest;
  seq: SequenceEntry[];
  pos: number;
  cycle: number;
  shown: boolean;
}

const FAIL_TTL_MS = 5 * 60_000;
const CONTINGENCY_RETRY_MS = 60_000;

export const TvPlayer = forwardRef<PlayerHandle, Props>(function TvPlayer(
  { manifest, paused = false, now, adoptImmediately = false, onStatus, onCycle, fit },
  ref,
) {
  const clock = useCallback(() => (now ? now() : new Date()), [now]);
  const [state, setState] = useState<State>(() => ({
    manifest,
    seq: buildSequence(manifest, clock()),
    pos: 0,
    cycle: 0,
    shown: false,
  }));
  const [contingency, setContingency] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const pendingRef = useRef<PlayerManifest | null>(null);
  const failedRef = useRef(new Map<string, number>());
  const opRef = useRef(0);
  const startedAtRef = useRef(Date.now());
  const elapsedRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const orientation = state.manifest.screen.orientation;
  const W = orientation === "vertical" ? 1080 : 1920;
  const H = orientation === "vertical" ? 1920 : 1080;

  /* ---------- adoção de nova versão ---------- */
  useEffect(() => {
    if (manifest === stateRef.current.manifest) return;
    if (adoptImmediately) {
      setState((s) => {
        const seq = buildSequence(manifest, clock());
        return { ...s, manifest, seq, pos: Math.min(s.pos, Math.max(0, seq.length - 1)) };
      });
      setContingency(false);
    } else {
      pendingRef.current = manifest;
    }
  }, [manifest, adoptImmediately, clock]);

  const isFailed = (pieceId: string) => {
    const t = failedRef.current.get(pieceId);
    if (!t) return false;
    if (Date.now() - t > FAIL_TTL_MS) {
      failedRef.current.delete(pieceId);
      return false;
    }
    return true;
  };

  /** Calcula o próximo passo (com virada de ciclo). */
  const step = useCallback(
    (s: State, dir: 1 | -1): State => {
      let { pos, cycle, manifest: m, seq } = s;
      pos += dir;
      if (pos >= seq.length) {
        if (pendingRef.current) {
          m = pendingRef.current;
          pendingRef.current = null;
        }
        seq = buildSequence(m, clock());
        pos = 0;
        cycle += 1;
      } else if (pos < 0) {
        pos = Math.max(0, seq.length - 1);
      }
      return { manifest: m, seq, pos, cycle, shown: true };
    },
    [clock],
  );

  /** Vai para a próxima peça exibível, pré-carregando suas mídias antes de trocar. */
  const go = useCallback(
    async (from: State, dir: 1 | -1, includeCurrent = false) => {
      const op = ++opRef.current;
      let s = includeCurrent ? from : step(from, dir);
      const limit = Math.max(s.seq.length, 1) * 2 + 2;
      for (let attempt = 0; attempt < limit; attempt++) {
        if (!s.seq.length) break;
        const entry = s.seq[s.pos];
        const piece = entry ? s.manifest.pieces[entry.pieceId] : undefined;
        if (piece && !isFailed(piece.id)) {
          const ok = await preloadAll(piece.assets, 12_000);
          if (op !== opRef.current) return; // outra navegação assumiu
          if (ok) {
            elapsedRef.current = 0;
            startedAtRef.current = Date.now();
            setContingency(false);
            setState({ ...s, shown: true });
            // Antecipa as mídias da peça seguinte.
            const nextEntry = s.seq[(s.pos + 1) % s.seq.length];
            const nextPiece = nextEntry ? s.manifest.pieces[nextEntry.pieceId] : undefined;
            if (nextPiece) void preloadAll(nextPiece.assets, 20_000);
            return;
          }
          failedRef.current.set(piece.id, Date.now());
        }
        s = step(s, dir);
      }
      if (op !== opRef.current) return;
      setState({ ...s, shown: true });
      setContingency(true);
    },
    [step],
  );

  /* ---------- primeira peça ---------- */
  useEffect(() => {
    void go(stateRef.current, 1, true);
    return () => {
      opRef.current++;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entry = state.shown && !contingency ? state.seq[state.pos] : undefined;
  const piece = entry ? state.manifest.pieces[entry.pieceId] : undefined;
  const durationSec = entry?.durationSec ?? 8;

  /* ---------- temporizador da peça atual ---------- */
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (contingency) {
      timerRef.current = setTimeout(() => {
        failedRef.current.clear();
        const s = stateRef.current;
        const m = pendingRef.current ?? s.manifest;
        pendingRef.current = null;
        void go({ manifest: m, seq: buildSequence(m, clock()), pos: 0, cycle: s.cycle + 1, shown: true }, 1, true);
      }, CONTINGENCY_RETRY_MS);
      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }
    if (!entry) return;
    if (paused) {
      elapsedRef.current += Date.now() - startedAtRef.current;
      return;
    }
    startedAtRef.current = Date.now();
    const remaining = Math.max(300, durationSec * 1000 - elapsedRef.current);
    timerRef.current = setTimeout(() => void go(stateRef.current, 1), remaining);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.key, state.cycle, paused, contingency, durationSec]);

  /* ---------- status para a prévia ---------- */
  useEffect(() => {
    onStatus?.({
      index: state.pos,
      total: state.seq.length,
      entry,
      sequence: state.seq,
      startedAt: startedAtRef.current - elapsedRef.current,
      durationSec,
      paused,
      contingency,
      version: state.manifest.version,
      cycle: state.cycle,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, contingency]);

  useEffect(() => {
    onCycle?.(state.cycle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.cycle]);

  useImperativeHandle(
    ref,
    () => ({
      next: () => void go(stateRef.current, 1),
      prev: () => void go(stateRef.current, -1),
      restart: () => {
        const s = stateRef.current;
        void go({ ...s, seq: buildSequence(s.manifest, clock()), pos: 0, cycle: s.cycle + 1 }, 1, true);
      },
      goTo: (i: number) => {
        const s = stateRef.current;
        if (i >= 0 && i < s.seq.length) void go({ ...s, pos: i }, 1, true);
      },
    }),
    [go, clock],
  );

  const onFail = useCallback(
    (reason: string) => {
      const s = stateRef.current;
      const e = s.seq[s.pos];
      if (e) failedRef.current.set(e.pieceId, Date.now());
      if (process.env.NODE_ENV !== "production") console.warn("[UORT TV] peça ignorada:", e?.pieceId, reason);
      void go(s, 1);
    },
    [go],
  );

  const playback = state.manifest.screen.playback;
  const slideKey = entry ? `${state.cycle}:${entry.key}` : "none";

  const content = useMemo(() => {
    if (contingency) return <Contingency key="contingency" ctx={state.manifest.context} orientation={orientation} W={W} H={H} />;
    if (!entry || !piece) return null;
    return (
      <Slide
        key={slideKey}
        piece={piece}
        ctx={state.manifest.context}
        orientation={orientation}
        W={W}
        H={H}
        safeAreaPct={playback.safeAreaPct}
        durationSec={durationSec}
        transition={entry.transition}
        onFail={onFail}
      />
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideKey, piece, contingency, orientation, playback.safeAreaPct, durationSec, onFail, state.manifest.context]);

  return (
    <Stage W={W} H={H} fit={fit ?? playback.fit} rotation={playback.rotation} background={state.manifest.context.colors.petrol}>
      <AnimatePresence initial={false}>{content}</AnimatePresence>
      {playback.showProgress && entry && !paused && (
        <motion.div
          key={`p-${slideKey}`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: durationSec, ease: "linear" }}
          style={{ position: "absolute", left: 0, bottom: 0, height: 6, width: "100%", background: "rgba(0,194,203,.7)", transformOrigin: "left", zIndex: 5 }}
        />
      )}
    </Stage>
  );
});
