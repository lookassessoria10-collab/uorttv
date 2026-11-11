"use client";
import { M } from "../m";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { ResolvedImage } from "@/types";
import type { TemplateProps, TemplateRender } from "./types";
import { Backdrop, EASE, Eyebrow, FadeUp, Photo, RevealWords, display } from "../primitives";

/* Institucional / estrutura: alterna de duas a quatro fotografias com movimento discreto. */

function useCycle(n: number, dur: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (n < 2) return;
    const step = (dur * 1000) / n;
    const t = setInterval(() => setI((x) => Math.min(x + 1, n - 1)), step);
    return () => clearInterval(t);
  }, [n, dur]);
  return i;
}

function Gallery({ photos, dur, idx }: { photos: ResolvedImage[]; dur: number; idx: number }) {
  const per = dur / Math.max(photos.length, 1);
  return (
    <AnimatePresence initial={false}>
      <M.div
        key={idx}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.1, ease: "easeInOut" }}
        style={{ position: "absolute", inset: 0 }}
      >
        <Photo image={photos[idx]} durationSec={per + 1} drift={idx % 2 ? -0.8 : 0.8} intensity={0.07} />
      </M.div>
    </AnimatePresence>
  );
}

function Caption({ text, idx, total, size }: { text?: string; idx: number; total: number; size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
      <div style={{ display: "flex", gap: 10 }}>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} style={{ width: i === idx ? 44 : 14, height: 8, borderRadius: 8, background: i === idx ? "var(--accent)" : "rgba(255,255,255,.4)", transition: "width .6s ease, background .6s ease" }} />
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {text && (
          <M.span
            key={text}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5, ease: EASE }}
            style={{ fontFamily: "var(--font-body)", fontSize: size, fontWeight: 600, color: "#fff", letterSpacing: "0.04em" }}
          >
            {text}
          </M.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function photosOf(p: TemplateProps["p"]) {
  return p.gallery.length ? p.gallery.slice(0, 4) : p.primary ? [p.primary] : [];
}

function H({ p, W, H: HH, pad, dur }: TemplateProps) {
  const c = p.content;
  const photos = photosOf(p);
  const idx = useCycle(photos.length, dur);
  return (
    <>
      <Backdrop variant="flat" />
      {photos.length > 0 && <Gallery photos={photos} dur={dur} idx={idx} />}
      <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(15deg, rgba(6,21,25,.92) 0%, rgba(6,21,25,.6) 32%, rgba(6,21,25,0) 60%)" }} />
      <div style={{ position: "absolute", left: pad + 20, bottom: pad + 20, width: W * 0.52, display: "flex", flexDirection: "column", gap: 26 }}>
        <Eyebrow delay={0.3}>{c.eyebrow || "Estrutura"}</Eyebrow>
        <h1 style={{ ...display(76, 500), color: "#fff" }}>
          <RevealWords text={c.title} delay={0.5} stagger={0.05} />
        </h1>
      </div>
      <div style={{ position: "absolute", right: pad + 20, bottom: pad + 30 }}>
        <FadeUp delay={1.2} y={10}>
          <Caption text={c.items[idx]?.title} idx={idx} total={photos.length} size={30} />
        </FadeUp>
      </div>
    </>
  );
}

function V({ p, W, H: HH, pad, dur }: TemplateProps) {
  const c = p.content;
  const photos = photosOf(p);
  const idx = useCycle(photos.length, dur);
  const photoH = HH * 0.64;
  return (
    <>
      <Backdrop variant="flat" />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: photoH, overflow: "hidden" }}>
        {photos.length > 0 && <Gallery photos={photos} dur={dur} idx={idx} />}
        <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(6,21,25,.75) 0%, rgba(6,21,25,0) 30%)" }} />
        <div style={{ position: "absolute", left: pad + 10, bottom: 50 }}>
          <FadeUp delay={1} y={10}>
            <Caption text={c.items[idx]?.title} idx={idx} total={photos.length} size={34} />
          </FadeUp>
        </div>
      </div>
      <M.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
        style={{ position: "absolute", left: 0, right: 0, top: photoH, height: 8, background: "var(--accent)", transformOrigin: "left" }}
      />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: photoH + 90, display: "flex", flexDirection: "column", gap: 30 }}>
        <Eyebrow delay={0.4}>{c.eyebrow || "Estrutura"}</Eyebrow>
        <h1 style={display(84, 500)}>
          <RevealWords text={c.title} delay={0.6} stagger={0.05} />
        </h1>
      </div>
    </>
  );
}

const institucional: TemplateRender = { horizontal: H, vertical: V };
export default institucional;
