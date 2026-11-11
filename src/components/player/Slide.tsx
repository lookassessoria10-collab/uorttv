"use client";
import { M } from "./m";
import { Component, type ReactNode } from "react";
import { motion, type TargetAndTransition, type Transition as MTransition } from "motion/react";
import type { InstitutionalContext, Orientation, RenderPiece, Transition } from "@/types";
import { TEMPLATE_RENDERERS } from "./templates";
import { themeVars } from "./primitives";

/** Biblioteca de transições entre peças (somente transform, opacity e clip-path). */
export const TRANSITION_PRESETS: Record<
  Transition,
  { label: string; initial: TargetAndTransition; animate: TargetAndTransition; exit: TargetAndTransition; transition: MTransition }
> = {
  fade: {
    label: "Fade",
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.9, ease: "easeInOut" },
  },
  dissolve: {
    label: "Dissolução lenta",
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 1.6, ease: "easeInOut" },
  },
  zoom: {
    label: "Zoom fotográfico",
    initial: { opacity: 0, scale: 1.06 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.985 },
    transition: { duration: 1.2, ease: [0.22, 1, 0.36, 1] },
  },
  slide: {
    label: "Deslocamento lateral",
    initial: { opacity: 0, x: "5%" },
    animate: { opacity: 1, x: "0%" },
    exit: { opacity: 0, x: "-3%" },
    transition: { duration: 1.1, ease: [0.22, 1, 0.36, 1] },
  },
  rise: {
    label: "Subida suave",
    initial: { opacity: 0, y: "4%" },
    animate: { opacity: 1, y: "0%" },
    exit: { opacity: 0, y: "-2%" },
    transition: { duration: 1.1, ease: [0.22, 1, 0.36, 1] },
  },
  mask: {
    label: "Máscara (cortina)",
    initial: { clipPath: "inset(0% 100% 0% 0%)" },
    animate: { clipPath: "inset(0% 0% 0% 0%)" },
    exit: { opacity: 0 },
    transition: { duration: 1.2, ease: [0.65, 0, 0.35, 1] },
  },
  arc: {
    label: "Arco (revelação circular)",
    initial: { clipPath: "circle(0% at 0% 100%)" },
    animate: { clipPath: "circle(150% at 0% 100%)" },
    exit: { opacity: 0 },
    transition: { duration: 1.4, ease: [0.65, 0, 0.35, 1] },
  },
};

class PieceBoundary extends Component<{ onError: (e: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error instanceof Error ? error.message : "erro ao exibir a peça");
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Conteúdo da peça (sem transição) — usado pelo player e pelas miniaturas do painel. */
export function PieceView({
  piece,
  ctx,
  orientation,
  W,
  H,
  safeAreaPct = 4,
  durationSec,
  onFail,
}: {
  piece: RenderPiece;
  ctx: InstitutionalContext;
  orientation: Orientation;
  W: number;
  H: number;
  safeAreaPct?: number;
  durationSec?: number;
  onFail?: (reason: string) => void;
}) {
  const R = TEMPLATE_RENDERERS[piece.template];
  const Comp = orientation === "vertical" ? R.vertical : R.horizontal;
  const pad = Math.round(Math.min(W, H) * (0.045 + safeAreaPct / 100));
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        ...themeVars(piece.theme, ctx, piece.accentColor, piece.backgroundColor),
        fontFamily: "var(--font-body)",
        color: "var(--fg)",
      }}
    >
      <PieceBoundary onError={(e) => onFail?.(e)}>
        <Comp p={piece} ctx={ctx} W={W} H={H} pad={pad} dur={durationSec ?? piece.durationSec} onFail={onFail} />
      </PieceBoundary>
    </div>
  );
}

export function Slide(props: Parameters<typeof PieceView>[0] & { transition: Transition }) {
  const t = TRANSITION_PRESETS[props.transition] ?? TRANSITION_PRESETS.fade;
  return (
    <M.div
      initial={t.initial}
      animate={t.animate}
      exit={t.exit}
      transition={t.transition}
      style={{ position: "absolute", inset: 0, willChange: "transform, opacity" }}
    >
      <PieceView {...props} />
    </M.div>
  );
}
