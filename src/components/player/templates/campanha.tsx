"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, Chip, EASE, FadeUp, Logo, Photo, RevealWords, body, display, isDark } from "../primitives";

/* Campanha institucional: faixa diagonal na cor da campanha, data em destaque e mensagem curta. */

function Ribbon({ W, H, angle, top, thickness }: { W: number; H: number; angle: number; top: number; thickness: number }) {
  return (
    <M.div
      aria-hidden
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 1.3, ease: EASE, delay: 0.1 }}
      style={{
        position: "absolute",
        left: -W * 0.2,
        width: W * 1.4,
        top,
        height: thickness,
        background: "linear-gradient(90deg, var(--accent) 0%, var(--accent2) 100%)",
        transform: `rotate(${angle}deg)`,
        transformOrigin: "left center",
        opacity: 0.9,
      }}
    />
  );
}

function DateBadge({ label, size, delay = 0.5 }: { label: string; size: number; delay?: number }) {
  if (!label) return null;
  return (
    <M.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: EASE, delay }}
      style={{
        alignSelf: "flex-start",
        padding: `${size * 0.35}px ${size * 0.8}px`,
        borderRadius: 999,
        background: "var(--accent)",
        color: "#fff",
        fontFamily: "var(--font-display)",
        fontWeight: 600,
        fontSize: size,
        letterSpacing: "0.02em",
      }}
    >
      {label}
    </M.div>
  );
}

function H({ p, ctx, W, H: HH, pad, dur }: TemplateProps) {
  const c = p.content;
  const dark = isDark(p.theme);
  return (
    <>
      <Backdrop variant="radial" />
      {p.primary && (
        <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: W * 0.42, WebkitMaskImage: "linear-gradient(90deg,transparent 0%,#000 35%)", maskImage: "linear-gradient(90deg,transparent 0%,#000 35%)" }}>
          <Photo image={p.primary} durationSec={dur} drift={-0.6} />
        </div>
      )}
      <Ribbon W={W} H={HH} angle={-8} top={HH * 0.86} thickness={26} />
      <Arcs size={760} count={4} gap={60} opacity={0.45} style={{ right: p.primary ? W * 0.3 : 120, top: -380 }} rotate={180} />
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad + 120, width: W * 0.55, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
        <FadeUp delay={0.2} y={10}>
          <p style={{ ...body(30), letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "var(--accent)" }}>{c.eyebrow}</p>
        </FadeUp>
        <DateBadge label={c.dateLabel} size={34} />
        <h1 style={display(94, 600)}>
          <RevealWords text={c.title} highlight={c.highlight} highlightStyle={{ color: "var(--accent)" }} delay={0.6} />
        </h1>
        {c.body && (
          <FadeUp delay={1.3}>
            <p style={body(36)}>{c.body}</p>
          </FadeUp>
        )}
        {c.items.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            {c.items.slice(0, 4).map((it, i) => (
              <Chip key={i} delay={1.4 + i * 0.12} size={30}>
                {it.title}
              </Chip>
            ))}
          </div>
        )}
        {c.disclaimer && (
          <FadeUp delay={1.9}>
            <p style={body(26)}>{c.disclaimer}</p>
          </FadeUp>
        )}
      </div>
      <div style={{ position: "absolute", right: pad + 20, bottom: pad + 10 }}>
        <Logo ctx={ctx} white={dark} height={70} delay={1.2} />
      </div>
    </>
  );
}

function V({ p, ctx, W, H: HH, pad, dur }: TemplateProps) {
  const c = p.content;
  const dark = isDark(p.theme);
  return (
    <>
      <Backdrop variant="radial" />
      {p.primary && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: HH * 0.4, WebkitMaskImage: "linear-gradient(180deg,#000 60%,transparent 100%)", maskImage: "linear-gradient(180deg,#000 60%,transparent 100%)" }}>
          <Photo image={p.primary} durationSec={dur} drift={0.5} />
        </div>
      )}
      <Ribbon W={W} H={HH} angle={-14} top={p.primary ? HH * 0.42 : HH * 0.2} thickness={30} />
      <Arcs size={1000} count={5} gap={70} opacity={0.35} style={{ left: W / 2 - 500, bottom: -620 }} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: p.primary ? HH * 0.47 : HH * 0.3, display: "flex", flexDirection: "column", gap: 34 }}>
        <FadeUp delay={0.2} y={10}>
          <p style={{ ...body(32), letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "var(--accent)" }}>{c.eyebrow}</p>
        </FadeUp>
        <DateBadge label={c.dateLabel} size={38} />
        <h1 style={display(100, 600)}>
          <RevealWords text={c.title} highlight={c.highlight} highlightStyle={{ color: "var(--accent)" }} delay={0.6} />
        </h1>
        {c.body && (
          <FadeUp delay={1.3}>
            <p style={body(40)}>{c.body}</p>
          </FadeUp>
        )}
        {c.items.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {c.items.slice(0, 4).map((it, i) => (
              <Chip key={i} delay={1.4 + i * 0.12} size={34}>
                {it.title}
              </Chip>
            ))}
          </div>
        )}
        {c.disclaimer && (
          <FadeUp delay={1.9}>
            <p style={body(30)}>{c.disclaimer}</p>
          </FadeUp>
        )}
      </div>
      <div style={{ position: "absolute", left: pad + 10, bottom: pad + 60 }}>
        <Logo ctx={ctx} white={dark} height={80} delay={1.2} />
      </div>
    </>
  );
}

const campanha: TemplateRender = { horizontal: H, vertical: V };
export default campanha;
