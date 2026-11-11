"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, ContactLine, EASE, ExceptionNotice, FadeUp, HoursRows, Photo, RevealWords, body, display } from "../primitives";

function Band({ text, delay = 0.5, size = 28 }: { text: string; delay?: number; size?: number }) {
  return (
    <M.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 16,
        padding: `${size * 0.55}px ${size * 1.1}px`,
        borderRadius: 999,
        background: "var(--accent2)",
        color: "#fff",
        fontFamily: "var(--font-body)",
        fontWeight: 700,
        fontSize: size,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        alignSelf: "flex-start",
        boxShadow: "0 18px 40px -24px rgba(11,37,44,.6)",
      }}
    >
      <M.span
        animate={{ opacity: [1, 0.35, 1] }}
        transition={{ duration: 2.4, repeat: 2, ease: "easeInOut", delay: delay + 0.8 }}
        style={{ width: size * 0.45, height: size * 0.45, borderRadius: 99, background: "#5CF0F6" }}
      />
      {text}
    </M.div>
  );
}

/* ---------------- Chamada ---------------- */

function ChamadaH({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop />
      {p.primary && (
        <M.div
          initial={{ clipPath: "ellipse(0% 120% at 0% 50%)" }}
          animate={{ clipPath: "ellipse(100% 120% at 0% 50%)" }}
          transition={{ duration: 1.4, ease: EASE }}
          style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: W * 0.47 }}
        >
          <Photo image={p.primary} durationSec={dur} drift={0.8} />
        </M.div>
      )}
      <Arcs size={760} count={3} gap={60} opacity={0.4} style={{ right: -260, top: -380 }} rotate={180} />
      <div style={{ position: "absolute", left: W * 0.5, right: pad + 20, top: pad + 10, bottom: pad, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34 }}>
        <Band text={c.eyebrow || ctx.urgentCare.name} delay={0.6} />
        <h1 style={display(88, 600)}>
          <RevealWords text={c.title} highlight={c.highlight} highlightStyle={{ color: "var(--accent)" }} delay={0.8} />
        </h1>
        {c.subtitle && (
          <FadeUp delay={1.3}>
            <p style={{ ...body(38), color: "var(--fg)" }}>{c.subtitle}</p>
          </FadeUp>
        )}
        {c.showHours && (
          <div style={{ marginTop: 6 }}>
            <HoursRows ctx={ctx} size={46} direction="row" gap={22} boxed delay={1.6} />
          </div>
        )}
        <ExceptionNotice ctx={ctx} size={26} delay={2} />
        {c.body && (
          <FadeUp delay={2}>
            <p style={body(30)}>{c.body}</p>
          </FadeUp>
        )}
        {c.showContact && <ContactLine ctx={ctx} size={36} delay={2.2} which="phone" />}
      </div>
    </>
  );
}

function ChamadaV({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  const photoH = H * 0.43;
  return (
    <>
      <Backdrop />
      {p.primary && (
        <M.div
          initial={{ clipPath: "ellipse(120% 0% at 50% 0%)" }}
          animate={{ clipPath: "ellipse(120% 100% at 50% 0%)" }}
          transition={{ duration: 1.4, ease: EASE }}
          style={{ position: "absolute", left: 0, right: 0, top: 0, height: photoH }}
        >
          <Photo image={p.primary} durationSec={dur} drift={0.6} />
        </M.div>
      )}
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: photoH - 40, bottom: pad + 30, display: "flex", flexDirection: "column", gap: 38 }}>
        <Band text={c.eyebrow || ctx.urgentCare.name} delay={0.7} size={30} />
        <h1 style={display(98, 600)}>
          <RevealWords text={c.title} highlight={c.highlight} highlightStyle={{ color: "var(--accent)" }} delay={0.9} />
        </h1>
        {c.subtitle && (
          <FadeUp delay={1.4}>
            <p style={{ ...body(42), color: "var(--fg)" }}>{c.subtitle}</p>
          </FadeUp>
        )}
        {c.showHours && <HoursRows ctx={ctx} size={50} direction="row" gap={22} boxed delay={1.7} />}
        <ExceptionNotice ctx={ctx} size={28} delay={2} />
        {c.body && (
          <FadeUp delay={2}>
            <p style={body(34)}>{c.body}</p>
          </FadeUp>
        )}
        <div style={{ flex: 1 }} />
        {c.showContact && <ContactLine ctx={ctx} size={44} delay={2.3} which="phone" />}
      </div>
    </>
  );
}

/* ---------------- Horários ---------------- */

function HorariosH({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop />
      {p.primary && (
        <div style={{ position: "absolute", inset: 0, opacity: 0.32 }}>
          <Photo image={p.primary} durationSec={dur} drift={0} />
        </div>
      )}
      <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(100deg, var(--bg) 0%, var(--bg) 40%, rgba(11,37,44,.82) 100%)" }} />
      <Arcs size={1200} count={5} gap={90} opacity={0.28} style={{ left: -420, bottom: -640 }} delay={0} />
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: W * 0.4, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
        <FadeUp delay={0.2} y={10}>
          <p style={{ ...body(28), letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--accent)", fontWeight: 700 }}>{c.eyebrow || "Horários"}</p>
        </FadeUp>
        <h1 style={display(92, 600)}>
          <RevealWords text={c.title || ctx.urgentCare.name} delay={0.35} />
        </h1>
        {c.subtitle && (
          <FadeUp delay={0.9}>
            <p style={body(34)}>{c.subtitle}</p>
          </FadeUp>
        )}
      </div>
      <div style={{ position: "absolute", right: pad + 20, top: pad, bottom: pad, width: W * 0.4, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34 }}>
        <HoursRows ctx={ctx} size={84} gap={40} delay={0.8} />
        <ExceptionNotice ctx={ctx} size={28} delay={1.4} />
        {c.showContact && (
          <div style={{ paddingTop: 30, borderTop: "1px solid var(--line)" }}>
            <ContactLine ctx={ctx} size={38} delay={1.5} which="phone" />
          </div>
        )}
      </div>
    </>
  );
}

function HorariosV({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const c = p.content;
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1100} count={5} gap={80} opacity={0.26} style={{ right: -560, top: -560 }} rotate={180} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 70, display: "flex", flexDirection: "column", gap: 30 }}>
        <FadeUp delay={0.2} y={10}>
          <p style={{ ...body(30), letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--accent)", fontWeight: 700 }}>{c.eyebrow || "Horários"}</p>
        </FadeUp>
        <h1 style={display(86, 600)}>
          <RevealWords text={c.title || ctx.urgentCare.name} delay={0.35} />
        </h1>
      </div>
      {p.primary && (
        <M.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.5 }}
          style={{ position: "absolute", left: pad + 10, right: pad + 10, top: H * 0.3, height: H * 0.21, borderRadius: 44, overflow: "hidden" }}
        >
          <Photo image={p.primary} durationSec={dur} drift={0.5} />
        </M.div>
      )}
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: p.primary ? H * 0.545 : H * 0.3, bottom: pad + 30, display: "flex", flexDirection: "column", gap: 40 }}>
        <HoursRows ctx={ctx} size={92} gap={44} delay={0.9} />
        <ExceptionNotice ctx={ctx} size={30} delay={1.4} />
        {c.subtitle && (
          <FadeUp delay={1.3}>
            <p style={body(36)}>{c.subtitle}</p>
          </FadeUp>
        )}
        <div style={{ flex: 1 }} />
        {c.showContact && <ContactLine ctx={ctx} size={46} delay={1.6} which="phone" />}
      </div>
    </>
  );
}

const prontoAtendimento: TemplateRender = {
  horizontal: (props) => (props.p.variant === "horarios" ? <HorariosH {...props} /> : <ChamadaH {...props} />),
  vertical: (props) => (props.p.variant === "horarios" ? <HorariosV {...props} /> : <ChamadaV {...props} />),
};
export default prontoAtendimento;
