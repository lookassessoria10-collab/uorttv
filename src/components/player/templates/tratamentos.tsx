"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, EASE, Eyebrow, FadeUp, Photo, RevealWords, body, display } from "../primitives";

function Card({ n, title, text, delay, size }: { n: number; title: string; text: string; delay: number; size: number }) {
  return (
    <M.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      style={{
        position: "relative",
        background: "var(--card)",
        border: "1px solid var(--line)",
        borderRadius: 36,
        padding: size * 0.9,
        display: "flex",
        flexDirection: "column",
        gap: size * 0.35,
        overflow: "hidden",
        boxShadow: "0 30px 60px -45px rgba(11,37,44,.45)",
      }}
    >
      <M.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1, ease: EASE, delay: delay + 0.3 }}
        style={{ position: "absolute", left: 0, top: 0, height: 6, width: "100%", background: "var(--accent)", transformOrigin: "left" }}
      />
      <span style={{ fontFamily: "var(--font-display)", fontSize: size * 0.8, fontWeight: 300, color: "var(--accent)", fontVariantNumeric: "tabular-nums" }}>
        {String(n).padStart(2, "0")}
      </span>
      <span style={{ ...display(size * 1.15, 600), color: "var(--cardfg)" }}>{title}</span>
      {text && <span style={{ ...body(size * 0.68) }}>{text}</span>}
    </M.div>
  );
}

function Disclaimer({ text, size, delay }: { text: string; size: number; delay: number }) {
  if (!text) return null;
  return (
    <FadeUp delay={delay} y={10} style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <span
        style={{
          width: size * 1.3,
          height: size * 1.3,
          borderRadius: 99,
          border: "2px solid var(--accent)",
          color: "var(--accent)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: size * 0.8,
          flexShrink: 0,
        }}
      >
        i
      </span>
      <span style={{ ...body(size), color: "var(--fg)", fontWeight: 500 }}>{text}</span>
    </FadeUp>
  );
}

function H({ p, W, H: HH, pad, dur }: TemplateProps) {
  const c = p.content;
  const items = c.items.slice(0, 4);
  return (
    <>
      <Backdrop variant="radial" />
      {p.primary && (
        <div style={{ position: "absolute", right: 0, top: 0, width: W * 0.32, height: HH * 0.5, WebkitMaskImage: "linear-gradient(200deg,#000 40%,transparent 95%)", maskImage: "linear-gradient(200deg,#000 40%,transparent 95%)" }}>
          <Photo image={p.primary} durationSec={dur} drift={0.4} />
        </div>
      )}
      <Arcs size={900} count={4} gap={70} opacity={0.35} style={{ right: -300, bottom: -450 }} />
      <div style={{ position: "absolute", left: pad + 20, right: pad + 20, top: pad + 20, display: "flex", flexDirection: "column", gap: 24, maxWidth: W * 0.62 }}>
        <Eyebrow delay={0.15}>{c.eyebrow || "Tratamentos"}</Eyebrow>
        <h1 style={display(76, 600)}>
          <RevealWords text={c.title} delay={0.3} />
        </h1>
      </div>
      <div
        style={{
          position: "absolute",
          left: pad + 20,
          right: pad + 20,
          top: HH * 0.36,
          display: "grid",
          gridTemplateColumns: `repeat(${Math.max(items.length, 1)}, 1fr)`,
          gap: 28,
        }}
      >
        {items.map((it, i) => (
          <Card key={i} n={i + 1} title={it.title} text={it.text} delay={0.8 + i * 0.18} size={48} />
        ))}
      </div>
      <div style={{ position: "absolute", left: pad + 20, right: pad + 20, bottom: pad + 10 }}>
        <Disclaimer text={c.disclaimer} size={30} delay={1.8} />
      </div>
    </>
  );
}

function V({ p, W, H: HH, pad }: TemplateProps) {
  const c = p.content;
  const items = c.items.slice(0, 4);
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1000} count={4} gap={70} opacity={0.32} style={{ right: -520, top: -480 }} rotate={180} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 80, display: "flex", flexDirection: "column", gap: 28 }}>
        <Eyebrow delay={0.15}>{c.eyebrow || "Tratamentos"}</Eyebrow>
        <h1 style={display(86, 600)}>
          <RevealWords text={c.title} delay={0.3} />
        </h1>
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: HH * 0.3, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 26 }}>
        {items.map((it, i) => (
          <Card key={i} n={i + 1} title={it.title} text={it.text} delay={0.8 + i * 0.18} size={52} />
        ))}
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, bottom: pad + 50 }}>
        <Disclaimer text={c.disclaimer} size={32} delay={1.8} />
      </div>
    </>
  );
}

const tratamentos: TemplateRender = { horizontal: H, vertical: V };
export default tratamentos;
