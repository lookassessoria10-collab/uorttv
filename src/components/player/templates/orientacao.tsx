"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, EASE, Eyebrow, FadeUp, Photo, RevealWords, body, display } from "../primitives";

/* Orientação de saúde: conteúdos educativos curtos (lista numerada ou cartões). Nunca diagnóstico. */

function Tip({ n, title, text, delay, size, card }: { n: number; title: string; text: string; delay: number; size: number; card?: boolean }) {
  return (
    <M.div
      initial={{ opacity: 0, x: card ? 0 : 40, y: card ? 40 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      style={{
        display: "flex",
        flexDirection: card ? "column" : "row",
        gap: card ? size * 0.4 : size * 0.8,
        alignItems: card ? "flex-start" : "baseline",
        ...(card
          ? { background: "var(--card)", border: "1px solid var(--line)", borderRadius: 36, padding: size * 0.9, boxShadow: "0 30px 60px -45px rgba(11,37,44,.4)" }
          : { paddingBottom: size * 0.7, borderBottom: "1px solid var(--line)" }),
      }}
    >
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: size * 1.7, lineHeight: 1, color: "var(--accent)", minWidth: card ? undefined : size * 2.1, fontVariantNumeric: "tabular-nums" }}>
        {String(n).padStart(2, "0")}
      </span>
      <div style={{ display: "flex", flexDirection: "column", gap: size * 0.25 }}>
        <span style={{ ...display(size * 1.1, 600), color: "var(--cardfg)" }}>{title}</span>
        {text && <span style={body(size * 0.75)}>{text}</span>}
      </div>
    </M.div>
  );
}

function Note({ text, size, delay, align = "left" }: { text: string; size: number; delay: number; align?: "left" | "center" }) {
  if (!text) return null;
  return (
    <FadeUp delay={delay} y={10}>
      <p style={{ ...body(size), color: "var(--fg)", fontWeight: 500, textAlign: align, borderLeft: align === "left" ? "4px solid var(--accent)" : undefined, paddingLeft: align === "left" ? 22 : 0 }}>{text}</p>
    </FadeUp>
  );
}

function ListaH({ p, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  const photoW = p.primary ? W * 0.3 : 0;
  return (
    <>
      <Backdrop variant="radial" />
      {p.primary && (
        <M.div
          initial={{ clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: 1.3, ease: EASE }}
          style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: photoW }}
        >
          <Photo image={p.primary} durationSec={dur} drift={0.5} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(11,37,44,0) 60%, var(--bg) 100%)" }} />
        </M.div>
      )}
      {!p.primary && <Arcs size={1000} count={5} gap={80} opacity={0.3} style={{ left: -400, bottom: -520 }} />}
      <div style={{ position: "absolute", left: photoW + pad + 20, top: pad, bottom: pad, width: p.primary ? W * 0.22 : W * 0.36, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Orientação de saúde"}</Eyebrow>
        <h1 style={display(p.primary ? 58 : 80, 600)}>
          <RevealWords text={c.title} delay={0.35} stagger={0.05} />
        </h1>
      </div>
      <div style={{ position: "absolute", right: pad + 20, top: pad, bottom: pad + 90, width: p.primary ? W * 0.335 : W * 0.4, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34 }}>
        {c.items.slice(0, 4).map((it, i) => (
          <Tip key={i} n={i + 1} title={it.title} text={it.text} delay={0.9 + i * 0.25} size={40} />
        ))}
      </div>
      <div style={{ position: "absolute", right: pad + 20, bottom: pad + 10, width: p.primary ? W * 0.335 : W * 0.4 }}>
        <Note text={c.disclaimer} size={28} delay={2} />
      </div>
    </>
  );
}

function ListaV({ p, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  const photoH = p.primary ? H * 0.3 : 0;
  return (
    <>
      <Backdrop variant="radial" />
      {p.primary && (
        <M.div
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 1.3, ease: EASE }}
          style={{ position: "absolute", left: 0, right: 0, top: 0, height: photoH }}
        >
          <Photo image={p.primary} durationSec={dur} drift={0.5} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(11,37,44,0) 50%, var(--bg) 100%)" }} />
        </M.div>
      )}
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: photoH + (p.primary ? 0 : pad + 120), bottom: pad + 40, display: "flex", flexDirection: "column", gap: 40 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Orientação de saúde"}</Eyebrow>
        <h1 style={display(84, 600)}>
          <RevealWords text={c.title} delay={0.35} stagger={0.05} />
        </h1>
        <div style={{ display: "flex", flexDirection: "column", gap: 36, marginTop: 20 }}>
          {c.items.slice(0, 4).map((it, i) => (
            <Tip key={i} n={i + 1} title={it.title} text={it.text} delay={0.9 + i * 0.25} size={44} />
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <Note text={c.disclaimer} size={32} delay={2} />
      </div>
    </>
  );
}

function CartoesH({ p, W, H, pad }: TemplateProps) {
  const c = p.content;
  const items = c.items.slice(0, 4);
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1500} count={5} gap={100} opacity={0.25} style={{ left: W / 2 - 750, top: -1050 }} rotate={180} />
      <div style={{ position: "absolute", left: pad, right: pad, top: pad + 50, display: "flex", flexDirection: "column", alignItems: "center", gap: 24, textAlign: "center" }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Orientação de saúde"}</Eyebrow>
        <h1 style={display(84, 600)}>
          <RevealWords text={c.title} delay={0.35} stagger={0.05} />
        </h1>
      </div>
      <div style={{ position: "absolute", left: pad + 40, right: pad + 40, top: H * 0.34, display: "grid", gridTemplateColumns: `repeat(${Math.max(items.length, 1)}, 1fr)`, gap: 32 }}>
        {items.map((it, i) => (
          <Tip key={i} card n={i + 1} title={it.title} text={it.text} delay={0.9 + i * 0.22} size={50} />
        ))}
      </div>
      <div style={{ position: "absolute", left: pad, right: pad, bottom: pad + 20 }}>
        <Note text={c.disclaimer} size={30} delay={2} align="center" />
      </div>
    </>
  );
}

function CartoesV({ p, W, H, pad }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1200} count={5} gap={90} opacity={0.25} style={{ left: W / 2 - 600, bottom: -760 }} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 90, display: "flex", flexDirection: "column", gap: 28 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Orientação de saúde"}</Eyebrow>
        <h1 style={display(92, 600)}>
          <RevealWords text={c.title} delay={0.35} stagger={0.05} />
        </h1>
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: H * 0.27, display: "flex", flexDirection: "column", gap: 26 }}>
        {c.items.slice(0, 4).map((it, i) => (
          <Tip key={i} card n={i + 1} title={it.title} text={it.text} delay={0.9 + i * 0.22} size={46} />
        ))}
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, bottom: pad + 60 }}>
        <Note text={c.disclaimer} size={32} delay={2} />
      </div>
    </>
  );
}

const orientacao: TemplateRender = {
  horizontal: (props) => (props.p.variant === "cartoes" ? <CartoesH {...props} /> : <ListaH {...props} />),
  vertical: (props) => (props.p.variant === "cartoes" ? <CartoesV {...props} /> : <ListaV {...props} />),
};
export default orientacao;
