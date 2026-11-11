"use client";
import { M } from "../m";
import { useEffect, useState } from "react";
import type { ResolvedImage } from "@/types";
import type { TemplateProps, TemplateRender } from "./types";
import { Backdrop, EASE, EASE_IN_OUT, Eyebrow, FadeUp, Logo, Photo, RevealWords, display, body } from "../primitives";

/*
 * Movimento em todas as fases da vida: as fases acendem uma a uma ao longo de uma trajetória
 * (horizontal na TV deitada, vertical na TV em pé) e a peça termina com o conceito da marca.
 */

function usePhase(n: number, dur: number) {
  const [i, setI] = useState(-1);
  useEffect(() => {
    const usable = Math.max(dur - 3, n * 1.2);
    const step = (usable * 1000) / n;
    let k = -1;
    const start = setTimeout(() => {
      k = 0;
      setI(0);
    }, 600);
    const t = setInterval(() => {
      if (k < 0) return;
      k = Math.min(k + 1, n);
      setI(k);
    }, step);
    return () => {
      clearTimeout(start);
      clearInterval(t);
    };
  }, [n, dur]);
  return i;
}

function PhaseNode({ active, done, label, word, size, align }: { active: boolean; done: boolean; label: string; word: string; size: number; align: "center" | "left" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", gap: 14, textAlign: align }}>
      <M.span
        animate={{ opacity: active || done ? 1 : 0.35 }}
        transition={{ duration: 0.6 }}
        style={{ ...body(size * 0.42), letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600, color: "var(--accent)" }}
      >
        {label}
      </M.span>
      <M.span
        animate={{ opacity: active ? 1 : done ? 0.75 : 0.22, y: active ? 0 : 6 }}
        transition={{ duration: 0.7, ease: EASE }}
        style={{ ...display(size, 500) }}
      >
        {word}
      </M.span>
    </div>
  );
}

function Dot({ on, size }: { on: boolean; size: number }) {
  return (
    <M.span
      animate={{ scale: on ? 1 : 0.6, opacity: on ? 1 : 0.4 }}
      transition={{ duration: 0.6, ease: EASE }}
      style={{ width: size, height: size, borderRadius: 99, background: on ? "var(--accent)" : "rgba(255,255,255,.6)", boxShadow: on ? "0 0 0 10px rgba(0,194,203,.18)" : "none", display: "block" }}
    />
  );
}

function photosFor(p: TemplateProps["p"]): (ResolvedImage | undefined)[] {
  return p.content.items.map((_, i) => p.gallery[i]);
}

function H({ p, ctx, W, H: HH, pad, dur }: TemplateProps) {
  const items = p.content.items.slice(0, 5);
  const i = usePhase(items.length, dur);
  const finished = i >= items.length;
  const photos = photosFor(p);
  const current = i >= 0 && i < items.length ? photos[i] : undefined;
  const y = HH * 0.6;
  const x0 = pad + 80;
  const x1 = W - pad - 80;
  const step = items.length > 1 ? (x1 - x0) / (items.length - 1) : 0;
  return (
    <>
      <Backdrop variant="radial" />
      {current && (
        <M.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 0.38 }} transition={{ duration: 1 }} style={{ position: "absolute", inset: 0 }}>
          <Photo image={current} durationSec={dur / items.length + 1} drift={0.8} />
        </M.div>
      )}
      <svg width={W} height={HH} style={{ position: "absolute", inset: 0 }} aria-hidden>
        <path d={`M ${x0 - 120} ${y} L ${x1 + 120} ${y}`} stroke="rgba(255,255,255,.18)" strokeWidth={3} />
        <M.path
          d={`M ${x0 - 120} ${y} L ${x1 + 120} ${y}`}
          stroke="var(--accent)"
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: finished ? 1 : Math.max(0, (i + 0.5) / items.length) }}
          transition={{ duration: 1.2, ease: EASE_IN_OUT }}
        />
      </svg>
      {items.map((it, k) => (
        <div key={k} style={{ position: "absolute", left: x0 + k * step - 200, width: 400, top: y - 12, display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <Dot on={k <= i} size={24} />
          <PhaseNode active={k === i} done={k < i} label={it.text} word={it.title} size={54} align="center" />
        </div>
      ))}
      <div style={{ position: "absolute", left: pad + 20, right: pad + 20, top: pad + 60, display: "flex", flexDirection: "column", gap: 26 }}>
        <Eyebrow delay={0.2}>{p.content.eyebrow || "Movimento"}</Eyebrow>
        {finished ? (
          <h1 style={display(100, 500)}>
            <RevealWords text={p.content.title || ctx.tagline} delay={0.1} stagger={0.06} />
          </h1>
        ) : (
          <FadeUp delay={0.4}>
            <p style={{ ...display(64, 400), color: "var(--muted)" }}>{ctx.shortName} acompanha cada fase.</p>
          </FadeUp>
        )}
      </div>
      {finished && (
        <div style={{ position: "absolute", right: pad + 20, bottom: pad + 20 }}>
          <Logo ctx={ctx} white height={86} delay={0.4} />
        </div>
      )}
    </>
  );
}

function V({ p, ctx, W, H: HH, pad, dur }: TemplateProps) {
  const items = p.content.items.slice(0, 5);
  const i = usePhase(items.length, dur);
  const finished = i >= items.length;
  const photos = photosFor(p);
  const current = i >= 0 && i < items.length ? photos[i] : undefined;
  const x = pad + 50;
  const y0 = HH * 0.36;
  const y1 = HH - pad - 300;
  const step = items.length > 1 ? (y1 - y0) / (items.length - 1) : 0;
  return (
    <>
      <Backdrop variant="radial" />
      {current && (
        <M.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 0.35 }} transition={{ duration: 1 }} style={{ position: "absolute", inset: 0 }}>
          <Photo image={current} durationSec={dur / items.length + 1} drift={0.6} />
        </M.div>
      )}
      <svg width={W} height={HH} style={{ position: "absolute", inset: 0 }} aria-hidden>
        <path d={`M ${x} ${y0 - 80} L ${x} ${y1 + 80}`} stroke="rgba(255,255,255,.18)" strokeWidth={3} />
        <M.path
          d={`M ${x} ${y0 - 80} L ${x} ${y1 + 80}`}
          stroke="var(--accent)"
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: finished ? 1 : Math.max(0, (i + 0.5) / items.length) }}
          transition={{ duration: 1.2, ease: EASE_IN_OUT }}
        />
      </svg>
      {items.map((it, k) => (
        <div key={k} style={{ position: "absolute", left: x - 12, top: y0 + k * step - 40, display: "flex", alignItems: "center", gap: 56 }}>
          <Dot on={k <= i} size={24} />
          <PhaseNode active={k === i} done={k < i} label={it.text} word={it.title} size={70} align="left" />
        </div>
      ))}
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 90, display: "flex", flexDirection: "column", gap: 28 }}>
        <Eyebrow delay={0.2}>{p.content.eyebrow || "Movimento"}</Eyebrow>
        {finished ? (
          <h1 style={display(96, 500)}>
            <RevealWords text={p.content.title || ctx.tagline} delay={0.1} stagger={0.06} />
          </h1>
        ) : (
          <FadeUp delay={0.4}>
            <p style={{ ...display(66, 400), color: "var(--muted)" }}>{ctx.shortName} acompanha cada fase.</p>
          </FadeUp>
        )}
      </div>
      {finished && (
        <div style={{ position: "absolute", left: pad + 10, bottom: pad + 60 }}>
          <Logo ctx={ctx} white height={90} delay={0.4} />
        </div>
      )}
    </>
  );
}

const movimento: TemplateRender = { horizontal: H, vertical: V };
export default movimento;
