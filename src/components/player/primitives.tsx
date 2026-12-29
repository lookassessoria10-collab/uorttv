"use client";
import { M } from "./m";
/**
 * Primitivos visuais do player (direção de arte da UORT TV).
 * Todas as medidas estão em pixels do palco de referência (1920 × 1080 ou 1080 × 1920).
 * Animações usam somente transform, opacity e clip-path.
 */
import { motion } from "motion/react";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import QRCode from "qrcode";
import type { InstitutionalContext, Piece, ResolvedImage } from "@/types";
import { formatHour, zonedParts, addDays, formatDateBR } from "@/lib/time";

export const EASE = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

/* ------------------------------------------------------------------ */
/* Tema                                                                */
/* ------------------------------------------------------------------ */

export function themeVars(theme: Piece["theme"], ctx: InstitutionalContext, accent?: string, bg?: string): CSSProperties {
  const c = ctx.colors;
  const base: Record<Piece["theme"], Record<string, string>> = {
    claro: {
      "--bg": bg ?? c.mist,
      "--bg2": c.pale,
      "--fg": c.ink,
      "--muted": "#4E6670",
      "--accent": accent ?? c.teal,
      "--accent2": c.deep,
      "--line": "rgba(11,37,44,.12)",
      "--card": "#FFFFFF",
      "--cardfg": c.ink,
    },
    escuro: {
      "--bg": bg ?? "#061519",
      "--bg2": c.petrol,
      "--fg": "#FFFFFF",
      "--muted": "rgba(255,255,255,.74)",
      "--accent": accent ?? c.cyan,
      "--accent2": c.teal,
      "--line": "rgba(255,255,255,.16)",
      "--card": "rgba(255,255,255,.08)",
      "--cardfg": "#FFFFFF",
    },
    petroleo: {
      "--bg": bg ?? c.petrol,
      "--bg2": c.deep,
      "--fg": "#FFFFFF",
      "--muted": "rgba(255,255,255,.76)",
      "--accent": accent ?? c.cyan,
      "--accent2": c.teal,
      "--line": "rgba(255,255,255,.16)",
      "--card": "rgba(255,255,255,.07)",
      "--cardfg": "#FFFFFF",
    },
    marca: {
      "--bg": bg ?? c.teal,
      "--bg2": c.deep,
      "--fg": "#FFFFFF",
      "--muted": "rgba(255,255,255,.84)",
      "--accent": accent ?? "#BFF1F4",
      "--accent2": c.petrol,
      "--line": "rgba(255,255,255,.22)",
      "--card": "rgba(255,255,255,.12)",
      "--cardfg": "#FFFFFF",
    },
  };
  const fontVar = (n: string) => `var(--f-${n.toLowerCase()})`;
  return { ...base[theme], "--font-display": fontVar(ctx.fonts?.display ?? "Onest"), "--font-body": fontVar(ctx.fonts?.body ?? "Figtree") } as CSSProperties;
}

export const isDark = (t: Piece["theme"]) => t !== "claro";

/* ------------------------------------------------------------------ */
/* Texto                                                               */
/* ------------------------------------------------------------------ */

/** Revela palavra por palavra, de baixo para cima, com máscara. */
export function RevealWords({
  text,
  delay = 0,
  stagger = 0.045,
  className,
  style,
  highlight,
  highlightStyle,
}: {
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
  style?: CSSProperties;
  highlight?: string;
  highlightStyle?: CSSProperties;
}) {
  const words = useMemo(() => {
    const hl = (highlight ?? "").trim().toLowerCase();
    const start = hl ? text.toLowerCase().lastIndexOf(hl) : -1;
    const out: { w: string; hl: boolean }[] = [];
    let pos = 0;
    for (const w of text.split(/\s+/).filter(Boolean)) {
      const i = text.indexOf(w, pos);
      pos = i + w.length;
      out.push({ w, hl: start >= 0 && i >= start && i < start + hl.length });
    }
    return out;
  }, [text, highlight]);
  return (
    <span className={className} style={style}>
      {words.map((x, i) => (
        <span key={i} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.08em", marginBottom: "-0.08em" }}>
          <M.span
            style={{ display: "inline-block", ...(x.hl ? highlightStyle : null) }}
            initial={{ y: "105%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 0.9, ease: EASE, delay: delay + i * stagger }}
          >
            {x.w}
          </M.span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

export function FadeUp({
  children,
  delay = 0,
  y = 28,
  x = 0,
  duration = 0.8,
  style,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  duration?: number;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <M.div
      className={className}
      style={style}
      initial={{ opacity: 0, y, x }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      transition={{ duration, ease: EASE, delay }}
    >
      {children}
    </M.div>
  );
}

export function Eyebrow({ children, delay = 0.1, style, dot = true }: { children: ReactNode; delay?: number; style?: CSSProperties; dot?: boolean }) {
  return (
    <FadeUp delay={delay} y={14} style={{ display: "flex", alignItems: "center", gap: 18, ...style }}>
      {dot && (
        <M.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.9, ease: EASE, delay: delay + 0.1 }}
          style={{ width: 56, height: 4, borderRadius: 4, background: "var(--accent)", transformOrigin: "left" }}
        />
      )}
      <span
        style={{
          fontFamily: "var(--font-body)",
          fontWeight: 600,
          fontSize: 28,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          color: "var(--accent)",
        }}
      >
        {children}
      </span>
    </FadeUp>
  );
}

export const display = (size: number, weight = 500): CSSProperties => ({
  fontFamily: "var(--font-display)",
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.04,
  letterSpacing: "-0.025em",
  color: "var(--fg)",
  margin: 0,
});

export const body = (size: number): CSSProperties => ({
  fontFamily: "var(--font-body)",
  fontSize: size,
  lineHeight: 1.35,
  color: "var(--muted)",
  margin: 0,
});

/* ------------------------------------------------------------------ */
/* Fotografia                                                          */
/* ------------------------------------------------------------------ */

/**
 * Fotografia com enquadramento (ponto focal e zoom) e movimento fotográfico discreto (Ken Burns).
 * `drift` define a direção do deslocamento; 0 desativa o movimento.
 */
export function Photo({
  image,
  durationSec,
  drift = 1,
  style,
  intensity = 0.06,
  fit = "cover",
}: {
  image: ResolvedImage;
  durationSec: number;
  drift?: number;
  style?: CSSProperties;
  intensity?: number;
  fit?: "cover" | "contain";
}) {
  const z = image.zoom || 1;
  const fx = image.focal?.x ?? 50;
  const fy = image.focal?.y ?? 50;
  const move = drift !== 0;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", ...style }}>
      <M.img
        src={image.src}
        alt={image.alt}
        decoding="async"
        draggable={false}
        initial={{ scale: z * (move ? 1 + intensity : 1), x: move ? `${drift * 1.2}%` : 0 }}
        animate={{ scale: z, x: move ? `${-drift * 1.2}%` : 0 }}
        transition={{ duration: durationSec + 1.5, ease: "linear" }}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: fit,
          objectPosition: `${fx}% ${fy}%`,
          transformOrigin: `${fx}% ${fy}%`,
          willChange: "transform",
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Geometria: arcos e trajetórias (remetem ao "U" e ao movimento)      */
/* ------------------------------------------------------------------ */

export function Arcs({
  size = 900,
  stroke = "var(--accent)",
  opacity = 0.5,
  count = 4,
  gap = 70,
  width = 3,
  delay = 0.2,
  style,
  rotate = 0,
}: {
  size?: number;
  stroke?: string;
  opacity?: number;
  count?: number;
  gap?: number;
  width?: number;
  delay?: number;
  style?: CSSProperties;
  rotate?: number;
}) {
  const r0 = size / 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: "absolute", overflow: "visible", pointerEvents: "none", transform: `rotate(${rotate}deg)`, ...style }}
      aria-hidden
    >
      {Array.from({ length: count }).map((_, i) => {
        const r = r0 - i * gap;
        if (r <= 0) return null;
        // Semicírculo inferior aberto para cima: o "U".
        const d = `M ${r0 - r} ${r0} A ${r} ${r} 0 0 0 ${r0 + r} ${r0}`;
        return (
          <M.path
            key={i}
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={width}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: opacity * (1 - i * 0.16) }}
            transition={{ duration: 2.2, ease: EASE_IN_OUT, delay: delay + i * 0.18 }}
          />
        );
      })}
    </svg>
  );
}

/** Linha curva de trajetória que se desenha ao longo do palco. */
export function Trajectory({
  W,
  H,
  d,
  stroke = "var(--accent)",
  opacity = 0.35,
  width = 3,
  delay = 0.4,
  duration = 2.6,
}: {
  W: number;
  H: number;
  d: string;
  stroke?: string;
  opacity?: number;
  width?: number;
  delay?: number;
  duration?: number;
}) {
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} aria-hidden>
      <M.path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity }}
        transition={{ duration, ease: EASE_IN_OUT, delay }}
      />
    </svg>
  );
}

/** Ponto luminoso que percorre suavemente a tela (movimento contínuo e lento). */
export function Glow({ x, y, size = 900, color = "var(--accent)", opacity = 0.18 }: { x: number; y: number; size?: number; color?: string; opacity?: number }) {
  return (
    <M.div
      aria-hidden
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity, scale: 1 }}
      transition={{ duration: 2.4, ease: EASE }}
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, transparent 65%)`,
        pointerEvents: "none",
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Marca, contato e informações                                        */
/* ------------------------------------------------------------------ */

export function Logo({ ctx, white, height = 96, delay = 0.2, style }: { ctx: InstitutionalContext; white?: boolean; height?: number; delay?: number; style?: CSSProperties }) {
  const src = white ? ctx.logoWhite : ctx.logoColor;
  if (!src) return <span style={{ ...display(height * 0.8, 700), ...style }}>{ctx.shortName}</span>;
  return (
    <M.img
      src={src}
      alt={ctx.clinicName}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: EASE, delay }}
      style={{ height, width: "auto", maxWidth: "100%", display: "block", objectFit: "contain", objectPosition: "left center", alignSelf: "flex-start", ...style }}
      draggable={false}
    />
  );
}

export function weekdayHoursToday(ctx: InstitutionalContext, now = new Date()) {
  const z = zonedParts(now, ctx.timezone);
  const exc = ctx.urgentCare.exceptions.find((e) => e.date === z.date);
  const row = ctx.urgentCare.hours.find((h) => h.weekdays.includes(z.weekday));
  return { exc, row, today: z.date };
}

/** Aviso de exceção de horário (feriado, mudança) dentro da antecedência configurada. */
export function upcomingException(ctx: InstitutionalContext, now = new Date()) {
  const z = zonedParts(now, ctx.timezone);
  return ctx.urgentCare.exceptions
    .filter((e) => e.date >= z.date && e.date <= addDays(z.date, e.noticeDaysBefore))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

export function exceptionText(e: { date: string; label: string; closed: boolean; open?: string; close?: string }, today: string) {
  const when = e.date === today ? "Hoje" : formatDateBR(e.date).slice(0, 5);
  if (e.closed) return `${when} · ${e.label}: Pronto Atendimento fechado`;
  return `${when} · ${e.label}: ${e.open ? formatHour(e.open) : ""} às ${e.close ? formatHour(e.close) : ""}`;
}

export function HoursRows({
  ctx,
  size = 40,
  delay = 0.6,
  direction = "column",
  gap = 18,
  boxed = false,
}: {
  ctx: InstitutionalContext;
  size?: number;
  delay?: number;
  direction?: "row" | "column";
  gap?: number;
  boxed?: boolean;
}) {
  const rows = ctx.urgentCare.hours;
  return (
    <div style={{ display: "flex", flexDirection: direction, gap }}>
      {rows.map((r, i) => (
        <FadeUp key={i} delay={delay + i * 0.12} y={16} style={boxed ? { flex: 1, background: "var(--card)", borderRadius: 28, padding: `${size * 0.6}px ${size * 0.75}px`, border: "1px solid var(--line)" } : undefined}>
          <div style={{ ...body(size * 0.62), color: "var(--muted)", fontWeight: 500, marginBottom: 6 }}>{r.label}</div>
          <div style={{ ...display(size, 600), color: "var(--fg)", fontVariantNumeric: "tabular-nums" }}>
            {formatHour(r.open)} <span style={{ color: "var(--accent)", fontWeight: 400 }}>às</span> {formatHour(r.close)}
          </div>
        </FadeUp>
      ))}
    </div>
  );
}

export function ExceptionNotice({ ctx, size = 28, delay = 1 }: { ctx: InstitutionalContext; size?: number; delay?: number }) {
  const e = upcomingException(ctx);
  if (!e) return null;
  const today = zonedParts(new Date(), ctx.timezone).date;
  return (
    <FadeUp delay={delay} y={10}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "14px 24px",
          borderRadius: 999,
          background: "#FFF4D6",
          color: "#5B4500",
          fontFamily: "var(--font-body)",
          fontWeight: 600,
          fontSize: size,
        }}
      >
        <span style={{ width: 12, height: 12, borderRadius: 99, background: "#C98A00" }} />
        {exceptionText(e, today)}
      </div>
    </FadeUp>
  );
}

function PhoneIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
function ChatIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}
export function PinIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function ContactLine({
  ctx,
  size = 32,
  delay = 0.9,
  which = "both",
  direction = "row",
  noteBelow = false,
}: {
  ctx: InstitutionalContext;
  size?: number;
  delay?: number;
  which?: "both" | "phone" | "whatsapp";
  direction?: "row" | "column";
  /** Legenda (ex.: "Telefone e WhatsApp") abaixo do número, para espaços estreitos. */
  noteBelow?: boolean;
}) {
  const digits = (s: string) => s.replace(/\D/g, "").replace(/^55/, "");
  // Mesmo número para ligação e WhatsApp: uma única linha, com os dois ícones.
  const shared = Boolean(ctx.phone && ctx.whatsapp && digits(ctx.phone) === digits(ctx.whatsapp));
  const items = (
    shared
      ? [{ icon: [<PhoneIcon key="p" size={size * 0.9} />, <ChatIcon key="w" size={size * 0.9} />], label: ctx.phone, note: "Telefone e WhatsApp" }]
      : [
          which !== "whatsapp" && ctx.phone ? { icon: <PhoneIcon size={size * 0.9} />, label: ctx.phone } : null,
          which !== "phone" && ctx.whatsapp ? { icon: <ChatIcon size={size * 0.9} />, label: ctx.whatsapp } : null,
        ]
  ).filter(Boolean) as { icon: ReactNode; label: string; note?: string }[];
  return (
    <FadeUp delay={delay} y={12} style={{ display: "flex", flexDirection: direction, gap: direction === "row" ? size * 1.4 : size * 0.5 }}>
      {items.map((it, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: size * 0.45, color: "var(--fg)" }}>
          <span style={{ color: "var(--accent)", display: "flex", gap: size * 0.25 }}>{it.icon}</span>
          <span style={{ display: "flex", flexDirection: noteBelow ? "column" : "row", alignItems: noteBelow ? "flex-start" : "center", gap: noteBelow ? size * 0.1 : size * 0.45 }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 500, fontSize: size, letterSpacing: "-0.01em", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{it.label}</span>
            {it.note && (
              <span style={{ fontFamily: "var(--font-body)", fontWeight: 500, fontSize: size * 0.55, color: "var(--muted)", whiteSpace: "nowrap" }}>{it.note}</span>
            )}
          </span>
        </div>
      ))}
    </FadeUp>
  );
}

export function MedicalFooter({ ctx, size = 20, style }: { ctx: InstitutionalContext; size?: number; style?: CSSProperties }) {
  if (!ctx.medicalLine) return null;
  return (
    <div style={{ fontFamily: "var(--font-body)", fontSize: size, color: "var(--muted)", opacity: 0.85, ...style }}>{ctx.medicalLine}</div>
  );
}

export function QrBlock({ url, size = 360, label, delay = 0.8 }: { url: string; size?: number; label?: string; delay?: number }) {
  const [svg, setSvg] = useState<string>("");
  useEffect(() => {
    let alive = true;
    QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#0B252C", light: "#FFFFFF" } })
      .then((s) => alive && setSvg(s))
      .catch(() => alive && setSvg(""));
    return () => {
      alive = false;
    };
  }, [url]);
  if (!svg) return null;
  return (
    <FadeUp delay={delay} y={20} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
      <div style={{ background: "#FFFFFF", padding: size * 0.09, borderRadius: size * 0.1, boxShadow: "0 30px 60px -30px rgba(0,0,0,.45)" }}>
        <div style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg.replace("<svg", `<svg width="${size}" height="${size}"`) }} />
      </div>
      {label && (
        <div style={{ ...body(24), color: "var(--fg)", textAlign: "center", maxWidth: size * 1.3, fontWeight: 500 }}>{label}</div>
      )}
    </FadeUp>
  );
}

export function Chip({ children, delay = 0, size = 28 }: { children: ReactNode; delay?: number; size?: number }) {
  return (
    <FadeUp delay={delay} y={14}>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: `${size * 0.45}px ${size * 0.85}px`,
          borderRadius: 999,
          border: "1.5px solid var(--line)",
          background: "var(--card)",
          color: "var(--cardfg)",
          fontFamily: "var(--font-body)",
          fontWeight: 500,
          fontSize: size,
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ width: size * 0.32, height: size * 0.32, borderRadius: 99, background: "var(--accent)" }} />
        {children}
      </span>
    </FadeUp>
  );
}

/** Fundo com gradiente suave e profundidade. */
export function Backdrop({ variant = "soft" }: { variant?: "soft" | "radial" | "flat" }) {
  const bg =
    variant === "flat"
      ? "var(--bg)"
      : variant === "radial"
        ? "radial-gradient(120% 90% at 85% 10%, var(--bg2) 0%, var(--bg) 60%)"
        : "linear-gradient(160deg, var(--bg) 0%, var(--bg) 45%, var(--bg2) 140%)";
  return <div aria-hidden style={{ position: "absolute", inset: 0, background: bg }} />;
}
