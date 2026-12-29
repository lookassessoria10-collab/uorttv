"use client";
import { M } from "../m";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, ContactLine, EASE, Eyebrow, FadeUp, Logo, MedicalFooter, PinIcon, QrBlock, RevealWords, body, display, isDark } from "../primitives";

/* Chamada para agendamento: telefone, WhatsApp, QR Code (com link real configurado) e endereço confirmado. */

function Address({ lines, size, delay }: { lines: string[]; size: number; delay: number }) {
  if (!lines.length) return null;
  return (
    <FadeUp delay={delay} y={10} style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
      <span style={{ color: "var(--accent)", marginTop: 4, display: "flex" }}>
        <PinIcon size={size * 1.2} />
      </span>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {lines.map((l, i) => (
          <span key={i} style={{ ...body(size), color: i === 0 ? "var(--fg)" : "var(--muted)", fontWeight: i === 0 ? 600 : 400 }}>
            {l}
          </span>
        ))}
      </div>
    </FadeUp>
  );
}

function H({ p, ctx, W, H: HH, pad }: TemplateProps) {
  const c = p.content;
  const qr = p.qrUrl;
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1100} count={5} gap={80} opacity={0.3} style={{ left: -460, bottom: -600 }} />
      <M.div
        initial={{ x: 80, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 1.1, ease: EASE, delay: 0.2 }}
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: W * 0.38,
          background: "var(--bg2)",
          borderTopLeftRadius: 120,
          borderBottomLeftRadius: 120,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {qr ? <QrBlock url={qr} size={380} label={c.qr.label || "Aponte a câmera do celular"} delay={0.9} /> : <Logo ctx={ctx} white={isDark(p.theme)} height={150} delay={0.8} />}
      </M.div>
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: W * 0.5, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Agendamento"}</Eyebrow>
        <h1 style={display(118, 600)}>
          <RevealWords text={c.title} delay={0.35} />
        </h1>
        {c.subtitle && (
          <FadeUp delay={0.9}>
            <p style={body(38)}>{c.subtitle}</p>
          </FadeUp>
        )}
        <div style={{ marginTop: 10 }}>
          <ContactLine ctx={ctx} size={56} delay={1.1} direction="column" />
        </div>
        {ctx.address.confirmed && <Address lines={ctx.address.lines} size={26} delay={1.5} />}
        {c.footer && (
          <FadeUp delay={1.7}>
            <p style={body(24)}>{c.footer}</p>
          </FadeUp>
        )}
        <MedicalFooter ctx={ctx} size={20} />
      </div>
    </>
  );
}

function V({ p, ctx, W, H: HH, pad }: TemplateProps) {
  const c = p.content;
  const qr = p.qrUrl;
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1200} count={5} gap={85} opacity={0.28} style={{ left: W / 2 - 600, top: -760 }} rotate={180} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 90, display: "flex", flexDirection: "column", gap: 30 }}>
        <Eyebrow delay={0.2}>{c.eyebrow || "Agendamento"}</Eyebrow>
        <h1 style={display(124, 600)}>
          <RevealWords text={c.title} delay={0.35} />
        </h1>
        {c.subtitle && (
          <FadeUp delay={0.9}>
            <p style={body(40)}>{c.subtitle}</p>
          </FadeUp>
        )}
        <div style={{ marginTop: 20 }}>
          <ContactLine ctx={ctx} size={60} delay={1.1} direction="column" noteBelow />
        </div>
      </div>
      {qr ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: HH * 0.5, display: "flex", justifyContent: "center" }}>
          <M.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.8 }}
            style={{ background: "var(--bg2)", borderRadius: 64, padding: "56px 70px" }}
          >
            <QrBlock url={qr} size={400} label={c.qr.label || "Aponte a câmera do celular"} delay={1.2} />
          </M.div>
        </div>
      ) : (
        <div style={{ position: "absolute", left: 0, right: 0, top: HH * 0.58, display: "flex", justifyContent: "center" }}>
          <Logo ctx={ctx} white={isDark(p.theme)} height={160} delay={0.9} />
        </div>
      )}
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, bottom: pad + 50, display: "flex", flexDirection: "column", gap: 16 }}>
        {ctx.address.confirmed && <Address lines={ctx.address.lines} size={28} delay={1.6} />}
        <MedicalFooter ctx={ctx} size={20} />
      </div>
    </>
  );
}

const agendamento: TemplateRender = { horizontal: H, vertical: V };
export default agendamento;
