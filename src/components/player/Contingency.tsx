"use client";
import type { InstitutionalContext, Orientation } from "@/types";
import { Arcs, Backdrop, FadeUp, Glow, Logo, display, body, themeVars } from "./primitives";

/** Tela institucional exibida quando nenhuma peça pode ser reproduzida. Nunca uma tela preta. */
export function Contingency({ ctx, orientation, W, H }: { ctx?: InstitutionalContext; orientation: Orientation; W: number; H: number }) {
  const c = ctx ?? FALLBACK_CTX;
  const vertical = orientation === "vertical";
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", ...themeVars("petroleo", c), color: "var(--fg)" }}>
      <Backdrop variant="radial" />
      <Glow x={W / 2} y={H * 0.8} size={vertical ? 1400 : 1600} opacity={0.2} />
      <Arcs size={vertical ? 1200 : 1400} count={6} gap={90} opacity={0.3} style={{ left: W / 2 - (vertical ? 600 : 700), top: H / 2 - (vertical ? 600 : 700) + 200 }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 48, textAlign: "center", padding: 120 }}>
        <Logo ctx={c} white height={vertical ? 150 : 140} delay={0.1} style={{ alignSelf: "center", objectPosition: "center" }} />
        <FadeUp delay={0.5}>
          <h1 style={display(vertical ? 76 : 70, 400)}>{c.contingency.message || c.tagline}</h1>
        </FadeUp>
        {c.contingency.title && (
          <FadeUp delay={0.8}>
            <p style={{ ...body(28), letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600 }}>{c.contingency.title}</p>
          </FadeUp>
        )}
      </div>
    </div>
  );
}

/** Usado quando nem o manifesto pôde ser obtido (primeiro acesso sem internet). */
export const FALLBACK_CTX: InstitutionalContext = {
  clinicName: "UORT Ortopedia e Traumatologia",
  shortName: "UORT",
  tagline: "Movimento em todas as fases da vida.",
  institutionalMessage: "",
  phone: "",
  whatsapp: "",
  whatsappUrl: "",
  siteUrl: "",
  schedulingUrl: "",
  address: { lines: [], confirmed: false },
  urgentCare: { name: "", hours: [], exceptions: [], note: "", noAppointmentNote: "" },
  appointments: { hours: [], note: "" },
  insurers: [],
  insurerNote: "",
  medicalLine: "",
  logoColor: "/brand/uort-logo.png",
  logoWhite: "/brand/uort-logo-branco.png",
  fonts: { display: "Onest", body: "Figtree" },
  colors: { petrol: "#0B252C", deep: "#0C5E6B", teal: "#178C9C", cyan: "#00C2CB", pale: "#E6F3F5", mist: "#F7FAFA", ink: "#0B252C" },
  contingency: { title: "UORT Ortopedia e Traumatologia", message: "Movimento em todas as fases da vida." },
  timezone: "America/Bahia",
};
