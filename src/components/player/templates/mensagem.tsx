"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, ContactLine, EASE, Eyebrow, FadeUp, Glow, Photo, RevealWords, Trajectory, body, display } from "../primitives";

/* Mensagem: frase de impacto tipográfica, com ou sem fotografia. */

function H({ p, ctx, W, H: HH, pad, dur }: TemplateProps) {
  const c = p.content;
  const hasPhoto = Boolean(p.primary) && p.variant === "foto";
  return (
    <>
      <Backdrop variant="radial" />
      <Glow x={W * 0.85} y={HH * 0.2} size={1300} opacity={0.18} color="#FFFFFF" />
      <Trajectory W={W} H={HH} d={`M -40 ${HH * 0.86} C ${W * 0.3} ${HH * 0.62}, ${W * 0.55} ${HH * 1.02}, ${W + 40} ${HH * 0.6}`} opacity={0.5} width={3} delay={0.3} duration={3} />
      {hasPhoto ? (
        <M.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.3, ease: EASE, delay: 0.2 }}
          style={{ position: "absolute", right: pad + 20, top: pad + 20, bottom: pad + 20, width: W * 0.36, borderRadius: 48, overflow: "hidden" }}
        >
          <Photo image={p.primary!} durationSec={dur} drift={0.6} />
        </M.div>
      ) : (
        <Arcs size={1000} count={5} gap={80} opacity={0.4} stroke="var(--fg)" style={{ right: -220, top: HH / 2 - 500 + 80 }} rotate={-90} />
      )}
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: hasPhoto ? W * 0.5 : W * 0.66, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
        <Eyebrow delay={0.2}>{c.eyebrow}</Eyebrow>
        <h1 style={display(hasPhoto ? 92 : 112, 500)}>
          <RevealWords text={c.title} highlight={c.highlight} highlightStyle={{ color: "var(--accent)" }} delay={0.4} stagger={0.06} />
        </h1>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={{ ...body(36), maxWidth: 1000 }}>{c.body}</p>
          </FadeUp>
        )}
        {c.showContact && <ContactLine ctx={ctx} size={34} delay={1.8} which="phone" />}
      </div>
    </>
  );
}

function V({ p, ctx, W, H: HH, pad, dur }: TemplateProps) {
  const c = p.content;
  const hasPhoto = Boolean(p.primary) && p.variant === "foto";
  return (
    <>
      <Backdrop variant="radial" />
      <Glow x={W * 0.2} y={HH * 0.1} size={1300} opacity={0.18} color="#FFFFFF" />
      <Trajectory W={W} H={HH} d={`M ${W * 0.12} -40 C ${W * 0.0} ${HH * 0.35}, ${W * 1.05} ${HH * 0.45}, ${W * 0.75} ${HH + 40}`} opacity={0.45} width={3} delay={0.3} duration={3} />
      {hasPhoto ? (
        <M.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.3, ease: EASE, delay: 0.2 }}
          style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 40, height: HH * 0.36, borderRadius: 48, overflow: "hidden" }}
        >
          <Photo image={p.primary!} durationSec={dur} drift={0.6} />
        </M.div>
      ) : (
        <Arcs size={1100} count={6} gap={80} opacity={0.38} stroke="var(--fg)" style={{ left: W / 2 - 550, bottom: -620 }} />
      )}
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: hasPhoto ? HH * 0.45 : HH * 0.22, display: "flex", flexDirection: "column", gap: 40 }}>
        <Eyebrow delay={0.2}>{c.eyebrow}</Eyebrow>
        <h1 style={display(hasPhoto ? 92 : 118, 500)}>
          <RevealWords text={c.title} highlight={c.highlight} highlightStyle={{ color: "var(--accent)" }} delay={0.4} stagger={0.06} />
        </h1>
        {c.body && (
          <FadeUp delay={1.4}>
            <p style={body(40)}>{c.body}</p>
          </FadeUp>
        )}
      </div>
      {c.showContact && (
        <div style={{ position: "absolute", left: pad + 10, bottom: pad + 50 }}>
          <ContactLine ctx={ctx} size={42} delay={1.8} which="phone" />
        </div>
      )}
    </>
  );
}

const mensagem: TemplateRender = { horizontal: H, vertical: V };
export default mensagem;
