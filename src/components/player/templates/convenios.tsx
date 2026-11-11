"use client";
import { M } from "../m";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, EASE, Eyebrow, FadeUp, RevealWords, body, display } from "../primitives";
import { chunk } from "@/lib/utils";

/* Convênios: grupos alternados de logos em grade espaçada. Composição estável, sem letras pequenas. */

function usePages(n: number, dur: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), (dur * 1000) / n);
    return () => clearInterval(t);
  }, [n, dur]);
  return i;
}

function LogoCard({ name, logo, h }: { name: string; logo?: string; h: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <div
      style={{
        background: "#FFFFFF",
        borderRadius: 28,
        height: h,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: `${h * 0.18}px ${h * 0.24}px`,
        border: "1px solid rgba(11,37,44,.08)",
        boxShadow: "0 24px 50px -40px rgba(11,37,44,.5)",
      }}
    >
      {logo && !broken ? (
        <img src={logo} alt={name} onError={() => setBroken(true)} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} draggable={false} />
      ) : (
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: h * 0.2, color: "#0B252C", textAlign: "center", lineHeight: 1.1 }}>{name}</span>
      )}
    </div>
  );
}

function Grid({ p, ctx, dur, cols, cardH, gap, defaultPerPage }: TemplateProps & { cols: number; cardH: number; gap: number; defaultPerPage: number }) {
  const per = p.content.perPage ?? defaultPerPage;
  const pages = chunk(ctx.insurers, per);
  const idx = usePages(pages.length, dur);
  return (
    <div style={{ position: "relative" }}>
      <AnimatePresence mode="wait" initial={false}>
        <M.div
          key={idx}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.7, ease: EASE }}
          style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap }}
        >
          {(pages[idx] ?? []).map((ins, k) => (
            <M.div key={ins.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: EASE, delay: 0.3 + k * 0.06 }}>
              <LogoCard name={ins.name} logo={ins.logo} h={cardH} />
            </M.div>
          ))}
        </M.div>
      </AnimatePresence>
      {pages.length > 1 && (
        <div style={{ display: "flex", gap: 10, marginTop: gap * 1.2 }}>
          {pages.map((_, k) => (
            <span key={k} style={{ width: k === idx ? 44 : 14, height: 8, borderRadius: 8, background: k === idx ? "var(--accent)" : "var(--line)", transition: "width .6s ease" }} />
          ))}
        </div>
      )}
    </div>
  );
}

function H(props: TemplateProps) {
  const { p, ctx, W, H: HH, pad } = props;
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={900} count={4} gap={70} opacity={0.3} style={{ left: -380, top: -420 }} rotate={180} />
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: W * 0.3, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28 }}>
        <Eyebrow delay={0.15}>{p.content.eyebrow || "Convênios"}</Eyebrow>
        <h1 style={display(70, 600)}>
          <RevealWords text={p.content.title} delay={0.3} stagger={0.05} />
        </h1>
        <FadeUp delay={1}>
          <p style={body(28)}>{ctx.insurerNote}</p>
        </FadeUp>
      </div>
      <div style={{ position: "absolute", left: W * 0.4, right: pad + 20, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Grid {...props} cols={4} cardH={HH * 0.2} gap={26} defaultPerPage={8} />
      </div>
    </>
  );
}

function V(props: TemplateProps) {
  const { p, ctx, W, H: HH, pad } = props;
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1000} count={4} gap={70} opacity={0.28} style={{ right: -520, bottom: -500 }} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 90, display: "flex", flexDirection: "column", gap: 28 }}>
        <Eyebrow delay={0.15}>{p.content.eyebrow || "Convênios"}</Eyebrow>
        <h1 style={display(84, 600)}>
          <RevealWords text={p.content.title} delay={0.3} stagger={0.05} />
        </h1>
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: HH * 0.3 }}>
        <Grid {...props} cols={2} cardH={HH * 0.105} gap={26} defaultPerPage={8} />
      </div>
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, bottom: pad + 60 }}>
        <FadeUp delay={1}>
          <p style={body(32)}>{ctx.insurerNote}</p>
        </FadeUp>
      </div>
    </>
  );
}

const convenios: TemplateRender = { horizontal: H, vertical: V };
export default convenios;
