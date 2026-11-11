"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, ContactLine, EASE, FadeUp, Glow, Logo, MedicalFooter, Photo, RevealWords, body, display } from "../primitives";

/* Abertura com fotografia: marca + conceito. Encerramento: composição gráfica com contato. */

function OpeningH({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const photo = p.primary;
  if (!photo || p.variant === "encerramento") return <ClosingH {...{ p, ctx, W, H, pad, dur }} />;
  return (
    <>
      <Backdrop variant="flat" />
      <div style={{ position: "absolute", left: W * 0.38, top: 0, right: 0, bottom: 0 }}>
        <Photo image={photo} durationSec={dur} drift={-1} intensity={0.08} />
      </div>
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(90deg, var(--bg) 0%, var(--bg) 36%, rgba(11,37,44,.78) 50%, rgba(11,37,44,0) 78%)",
        }}
      />
      <Arcs size={1100} count={5} gap={80} opacity={0.35} style={{ left: -330, bottom: -560 }} delay={0.1} />
      <div style={{ position: "absolute", left: pad + 20, top: 0, bottom: 0, width: W * 0.42, display: "flex", flexDirection: "column", justifyContent: "center", gap: 48 }}>
        {p.content.showLogo && <Logo ctx={ctx} white height={128} delay={0.15} />}
        <M.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.5 }}
          style={{ width: 140, height: 4, background: "var(--accent)", transformOrigin: "left", borderRadius: 4 }}
        />
        <h1 style={display(96, 500)}>
          <RevealWords text={p.content.title || ctx.tagline} delay={0.7} stagger={0.07} />
        </h1>
        {p.content.eyebrow && (
          <FadeUp delay={1.5} y={12}>
            <p style={{ ...body(30), letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600 }}>{p.content.eyebrow}</p>
          </FadeUp>
        )}
      </div>
    </>
  );
}

function OpeningV({ p, ctx, W, H, pad, dur }: TemplateProps) {
  const photo = p.primary;
  if (!photo || p.variant === "encerramento") return <ClosingV {...{ p, ctx, W, H, pad, dur }} />;
  return (
    <>
      <Backdrop variant="flat" />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: H * 0.68 }}>
        <Photo image={photo} durationSec={dur} drift={0.6} intensity={0.08} />
      </div>
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(11,37,44,.35) 0%, rgba(11,37,44,0) 22%, rgba(11,37,44,0) 40%, var(--bg) 66%, var(--bg) 100%)",
        }}
      />
      <Arcs size={1000} count={5} gap={76} opacity={0.32} style={{ right: -500, bottom: -420 }} delay={0.2} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, bottom: pad + 120, display: "flex", flexDirection: "column", gap: 44 }}>
        {p.content.showLogo && <Logo ctx={ctx} white height={120} delay={0.2} />}
        <M.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.5 }}
          style={{ width: 140, height: 4, background: "var(--accent)", transformOrigin: "left", borderRadius: 4 }}
        />
        <h1 style={display(108, 500)}>
          <RevealWords text={p.content.title || ctx.tagline} delay={0.7} stagger={0.07} />
        </h1>
        {p.content.eyebrow && (
          <FadeUp delay={1.5} y={12}>
            <p style={{ ...body(30), letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600 }}>{p.content.eyebrow}</p>
          </FadeUp>
        )}
      </div>
    </>
  );
}

function ClosingH({ p, ctx, W, H, pad }: TemplateProps) {
  return (
    <>
      <Backdrop variant="radial" />
      <Glow x={W / 2} y={H * 0.95} size={1500} opacity={0.22} />
      <Arcs size={1400} count={6} gap={90} opacity={0.32} style={{ left: W / 2 - 700, top: H * 0.5 - 700 + 160 }} delay={0} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 46, textAlign: "center", paddingBottom: 80 }}>
        {p.content.showLogo !== false && <Logo ctx={ctx} white height={150} delay={0.3} style={{ alignSelf: "center", objectPosition: "center" }} />}
        <h2 style={{ ...display(68, 400), maxWidth: 1300 }}>
          <RevealWords text={p.content.title || ctx.tagline} delay={0.9} stagger={0.06} />
        </h2>
      </div>
      {p.content.showContact && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: pad + 30, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <ContactLine ctx={ctx} size={34} delay={1.6} />
          <MedicalFooter ctx={ctx} size={20} />
        </div>
      )}
    </>
  );
}

function ClosingV({ p, ctx, W, H, pad }: TemplateProps) {
  return (
    <>
      <Backdrop variant="radial" />
      <Glow x={W / 2} y={H * 0.62} size={1400} opacity={0.2} />
      <Arcs size={1300} count={7} gap={85} opacity={0.3} style={{ left: W / 2 - 650, top: H * 0.38 - 650 + 250 }} delay={0} />
      <div style={{ position: "absolute", left: pad, right: pad, top: H * 0.27, display: "flex", flexDirection: "column", alignItems: "center", gap: 60, textAlign: "center" }}>
        {p.content.showLogo !== false && <Logo ctx={ctx} white height={150} delay={0.3} style={{ alignSelf: "center", objectPosition: "center" }} />}
        <h2 style={{ ...display(84, 400) }}>
          <RevealWords text={p.content.title || ctx.tagline} delay={0.9} stagger={0.06} />
        </h2>
        {p.content.eyebrow && (
          <FadeUp delay={1.5} y={10}>
            <p style={{ ...body(28), letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600 }}>{p.content.eyebrow}</p>
          </FadeUp>
        )}
      </div>
      {p.content.showContact && (
        <div style={{ position: "absolute", left: pad, right: pad, bottom: pad + 70, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <ContactLine ctx={ctx} size={44} delay={1.6} direction="column" />
          <MedicalFooter ctx={ctx} size={20} style={{ textAlign: "center" }} />
        </div>
      )}
    </>
  );
}

const abertura: TemplateRender = { horizontal: OpeningH, vertical: OpeningV };
export default abertura;
