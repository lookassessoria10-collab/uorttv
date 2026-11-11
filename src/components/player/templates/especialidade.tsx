"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, Chip, ContactLine, EASE, EASE_IN_OUT, Eyebrow, FadeUp, Glow, Photo, RevealWords, body, display } from "../primitives";

/* Destaque de especialidade em quatro composições: painel, imersivo, recorte e tipográfico. */

function Name({ text, size, delay = 0.35, color = "var(--accent)" }: { text: string; size: number; delay?: number; color?: string }) {
  if (!text) return null;
  return (
    <div style={{ ...display(size, 600), color, letterSpacing: "-0.04em", lineHeight: 0.95 }}>
      <RevealWords text={text} delay={delay} stagger={0.08} />
    </div>
  );
}

function Chips({ items, delay, size = 28 }: { items: { title: string }[]; delay: number; size?: number }) {
  if (!items.length) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
      {items.slice(0, 4).map((it, i) => (
        <Chip key={i} delay={delay + i * 0.12} size={size}>
          {it.title}
        </Chip>
      ))}
    </div>
  );
}

/* ---------------- Painel (foto ampla com fusão) ---------------- */

function PainelH({ p, ctx, W, pad, dur }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop />
      {p.primary && (
        <div
          style={{
            position: "absolute",
            left: W * 0.36,
            right: 0,
            top: 0,
            bottom: 0,
            WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 28%)",
            maskImage: "linear-gradient(90deg, transparent 0%, #000 28%)",
          }}
        >
          <Photo image={p.primary} durationSec={dur} drift={-0.8} />
        </div>
      )}
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: W * 0.45, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
        <Eyebrow delay={0.15}>{c.eyebrow || "Especialidade"}</Eyebrow>
        <Name text={c.highlight} size={168} />
        <h2 style={display(56, 500)}>
          <RevealWords text={c.title} delay={0.8} stagger={0.04} />
        </h2>
        {c.body && (
          <FadeUp delay={1.3}>
            <p style={body(32)}>{c.body}</p>
          </FadeUp>
        )}
        <Chips items={c.items} delay={1.6} />
        {c.showContact && (
          <div style={{ marginTop: 16 }}>
            <ContactLine ctx={ctx} size={32} delay={2} which="phone" />
          </div>
        )}
      </div>
    </>
  );
}

function PainelV({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop />
      {p.primary && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: H * 0.56,
            WebkitMaskImage: "linear-gradient(180deg, #000 70%, transparent 100%)",
            maskImage: "linear-gradient(180deg, #000 70%, transparent 100%)",
          }}
        >
          <Photo image={p.primary} durationSec={dur} drift={0.5} />
        </div>
      )}
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: H * 0.47, bottom: pad + 30, display: "flex", flexDirection: "column", gap: 30 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Especialidade"}</Eyebrow>
        <Name text={c.highlight} size={180} />
        <h2 style={display(62, 500)}>
          <RevealWords text={c.title} delay={0.8} stagger={0.04} />
        </h2>
        {c.body && (
          <FadeUp delay={1.3}>
            <p style={body(36)}>{c.body}</p>
          </FadeUp>
        )}
        <Chips items={c.items} delay={1.6} size={30} />
        <div style={{ flex: 1 }} />
        {c.showContact && <ContactLine ctx={ctx} size={40} delay={2} which="phone" />}
      </div>
    </>
  );
}

/* ---------------- Imersivo (foto em tela cheia) ---------------- */

function ImersivoH({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop variant="flat" />
      {p.primary && <Photo image={p.primary} durationSec={dur} drift={1} intensity={0.07} />}
      <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(6,21,25,.94) 0%, rgba(6,21,25,.82) 34%, rgba(6,21,25,0) 66%)" }} />
      <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(6,21,25,.7) 0%, rgba(6,21,25,0) 35%)" }} />
      <M.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 1.4, ease: EASE_IN_OUT, delay: 0.2 }}
        style={{ position: "absolute", left: pad, top: H * 0.22, height: H * 0.56, width: 4, background: "var(--accent)", transformOrigin: "top", borderRadius: 4 }}
      />
      <div style={{ position: "absolute", left: pad + 60, top: 0, bottom: 0, width: W * 0.46, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28 }}>
        <Eyebrow delay={0.3} dot={false}>
          {c.eyebrow || "Especialidade"}
        </Eyebrow>
        <Name text={c.highlight} size={150} delay={0.45} />
        <h2 style={display(60, 500)}>
          <RevealWords text={c.title} delay={0.9} stagger={0.045} />
        </h2>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={body(32)}>{c.body}</p>
          </FadeUp>
        )}
      </div>
      {c.showContact && (
        <div style={{ position: "absolute", right: pad + 20, bottom: pad + 10 }}>
          <div style={{ padding: "22px 34px", borderRadius: 999, background: "rgba(6,21,25,.55)", border: "1px solid var(--line)" }}>
            <ContactLine ctx={ctx} size={32} delay={2} which="phone" />
          </div>
        </div>
      )}
    </>
  );
}

function ImersivoV({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop variant="flat" />
      {p.primary && <Photo image={p.primary} durationSec={dur} drift={0.7} intensity={0.07} />}
      <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(6,21,25,.97) 0%, rgba(6,21,25,.9) 36%, rgba(6,21,25,0) 66%)" }} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, bottom: pad + 40, display: "flex", flexDirection: "column", gap: 30 }}>
        <Eyebrow delay={0.3}>{c.eyebrow || "Especialidade"}</Eyebrow>
        <Name text={c.highlight} size={170} delay={0.45} />
        <h2 style={display(66, 500)}>
          <RevealWords text={c.title} delay={0.9} stagger={0.045} />
        </h2>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={body(36)}>{c.body}</p>
          </FadeUp>
        )}
        {c.showContact && (
          <div style={{ marginTop: 24, paddingTop: 30, borderTop: "1px solid var(--line)" }}>
            <ContactLine ctx={ctx} size={40} delay={2} which="phone" />
          </div>
        )}
      </div>
    </>
  );
}

/* ---------------- Recorte (foto em arco) ---------------- */

function Arch({ p, w, h, dur, delay = 0.2 }: { p: TemplateProps["p"]; w: number; h: number; dur: number; delay?: number }) {
  if (!p.primary) return null;
  return (
    <M.div
      initial={{ clipPath: `inset(100% 0 0 0 round ${w / 2}px ${w / 2}px 0 0)` }}
      animate={{ clipPath: `inset(0% 0 0 0 round ${w / 2}px ${w / 2}px 0 0)` }}
      transition={{ duration: 1.5, ease: EASE, delay }}
      style={{ position: "absolute", inset: 0, width: w, height: h }}
    >
      <Photo image={p.primary} durationSec={dur} drift={0.5} />
    </M.div>
  );
}

function RecorteH({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  const aw = 700;
  const ah = H - pad * 2 + 60;
  return (
    <>
      <Backdrop variant="radial" />
      <div style={{ position: "absolute", right: pad + 60, bottom: 0, width: aw, height: ah }}>
        <Arcs size={aw + 220} count={3} gap={55} opacity={0.5} style={{ left: -110, top: -(aw + 220) / 2 + aw / 2 - 40 }} rotate={180} delay={0.6} />
        <Arch p={p} w={aw} h={ah} dur={dur} />
      </div>
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: W * 0.5, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
        <Eyebrow delay={0.3}>{c.eyebrow || "Especialidade"}</Eyebrow>
        <Name text={c.highlight} size={168} delay={0.45} />
        <h2 style={display(58, 500)}>
          <RevealWords text={c.title} delay={0.9} stagger={0.045} />
        </h2>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={body(32)}>{c.body}</p>
          </FadeUp>
        )}
        <Chips items={c.items} delay={1.6} />
        {c.showContact && (
          <div style={{ marginTop: 12 }}>
            <ContactLine ctx={ctx} size={32} delay={2} which="phone" />
          </div>
        )}
      </div>
    </>
  );
}

function RecorteV({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  const aw = W - pad * 2 - 160;
  const ah = H * 0.43;
  return (
    <>
      <Backdrop variant="radial" />
      <div style={{ position: "absolute", left: (W - aw) / 2, top: pad + 60, width: aw, height: ah }}>
        <Arcs size={aw + 200} count={3} gap={50} opacity={0.5} style={{ left: -100, top: -(aw + 200) / 2 + aw / 2 - 30 }} rotate={180} delay={0.6} />
        <Arch p={p} w={aw} h={ah} dur={dur} />
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 60 + ah + 70, bottom: pad + 30, display: "flex", flexDirection: "column", gap: 28 }}>
        <Eyebrow delay={0.3}>{c.eyebrow || "Especialidade"}</Eyebrow>
        <Name text={c.highlight} size={164} delay={0.45} />
        <h2 style={display(60, 500)}>
          <RevealWords text={c.title} delay={0.9} stagger={0.045} />
        </h2>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={body(36)}>{c.body}</p>
          </FadeUp>
        )}
        <div style={{ flex: 1 }} />
        {c.showContact && <ContactLine ctx={ctx} size={40} delay={2} which="phone" />}
      </div>
    </>
  );
}

/* ---------------- Tipográfico (sem foto) ---------------- */

/** Dois arcos que se encontram: abstração de uma articulação em movimento. */
function Joint({ size, delay = 0.2 }: { size: number; delay?: number }) {
  const r = size / 2;
  return (
    <svg width={size} height={size * 1.25} viewBox={`0 0 ${size} ${size * 1.25}`} style={{ overflow: "visible" }} aria-hidden>
      {[0, 1, 2].map((i) => (
        <M.path
          key={`t${i}`}
          d={`M ${i * 40} ${size * 0.05} L ${i * 40} ${r * 0.55} A ${r - i * 40} ${r - i * 40} 0 0 0 ${size - i * 40} ${r * 0.55} L ${size - i * 40} ${size * 0.05}`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={i === 0 ? 6 : 3}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 - i * 0.3 }}
          transition={{ duration: 2, ease: EASE_IN_OUT, delay: delay + i * 0.15 }}
        />
      ))}
      {[0, 1, 2].map((i) => (
        <M.path
          key={`b${i}`}
          d={`M ${i * 40} ${size * 1.2} L ${i * 40} ${size * 1.25 - r * 0.55 + 10} A ${r - i * 40} ${r - i * 40} 0 0 1 ${size - i * 40} ${size * 1.25 - r * 0.55 + 10} L ${size - i * 40} ${size * 1.2}`}
          fill="none"
          stroke="var(--fg)"
          strokeWidth={i === 0 ? 6 : 3}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0, y: 30 }}
          animate={{ pathLength: 1, opacity: 0.85 - i * 0.3, y: 0 }}
          transition={{ duration: 2, ease: EASE_IN_OUT, delay: delay + 0.5 + i * 0.15 }}
        />
      ))}
    </svg>
  );
}

function TipoH({ p, ctx, W, H, pad }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop variant="radial" />
      <Glow x={W * 0.78} y={H * 0.5} size={1200} opacity={0.2} />
      <div style={{ position: "absolute", right: pad + 170, top: H / 2 - 290 }}>
        <Joint size={420} />
      </div>
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: W * 0.56, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Especialidade"}</Eyebrow>
        <Name text={c.highlight} size={230} delay={0.35} color="var(--fg)" />
        <h2 style={{ ...display(64, 500), color: "var(--accent)" }}>
          <RevealWords text={c.title} delay={0.9} stagger={0.045} />
        </h2>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={body(34)}>{c.body}</p>
          </FadeUp>
        )}
        {c.showContact && (
          <div style={{ marginTop: 14 }}>
            <ContactLine ctx={ctx} size={34} delay={2} which="phone" />
          </div>
        )}
      </div>
    </>
  );
}

function TipoV({ p, ctx, W, H, pad }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop variant="radial" />
      <Glow x={W * 0.5} y={H * 0.3} size={1200} opacity={0.2} />
      <div style={{ position: "absolute", left: W / 2 - 200, top: pad + 120 }}>
        <Joint size={400} />
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: H * 0.43, bottom: pad + 30, display: "flex", flexDirection: "column", gap: 32 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Especialidade"}</Eyebrow>
        <Name text={c.highlight} size={200} delay={0.35} color="var(--fg)" />
        <h2 style={{ ...display(68, 500), color: "var(--accent)" }}>
          <RevealWords text={c.title} delay={0.9} stagger={0.045} />
        </h2>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={body(38)}>{c.body}</p>
          </FadeUp>
        )}
        <div style={{ flex: 1 }} />
        {c.showContact && <ContactLine ctx={ctx} size={42} delay={2} which="phone" />}
      </div>
    </>
  );
}

const pick = (variant: string, map: Record<string, (props: TemplateProps) => React.ReactNode>, fallback: string) => map[variant] ?? map[fallback];

const especialidade: TemplateRender = {
  horizontal: (props) => {
    const C = pick(props.p.primary ? props.p.variant : "tipografico", { painel: PainelH, imersivo: ImersivoH, recorte: RecorteH, tipografico: TipoH }, "painel");
    return <>{C(props)}</>;
  },
  vertical: (props) => {
    const C = pick(props.p.primary ? props.p.variant : "tipografico", { painel: PainelV, imersivo: ImersivoV, recorte: RecorteV, tipografico: TipoV }, "painel");
    return <>{C(props)}</>;
  },
};
export default especialidade;
