"use client";
import { M } from "../m";
/* Vídeo, arte pronta e personagem institucional. */
import { useEffect, useRef, useState } from "react";
import type { TemplateProps, TemplateRender } from "./types";
import { Arcs, Backdrop, EASE, Eyebrow, FadeUp, Logo, Photo, RevealWords, body, display, isDark } from "../primitives";

/* ---------------- Vídeo (sem áudio, com imagem substituta) ---------------- */

function VideoPiece({ p, W, H, onFail }: TemplateProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const v = p.video!;
  const sameShape = (v.width >= v.height) === W >= H;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = true;
    const play = el.play();
    if (play && typeof play.catch === "function") play.catch(() => setFailed(true));
    return () => {
      // Libera o decodificador ao sair da peça (evita acúmulo de memória em uso prolongado).
      try {
        el.pause();
        el.removeAttribute("src");
        el.load();
      } catch {
        /* ignore */
      }
    };
  }, []);

  useEffect(() => {
    if (failed && !v.poster) onFail?.("vídeo não reproduzido e sem imagem substituta");
  }, [failed, v.poster, onFail]);

  if (failed && v.poster) {
    return (
      <>
        <Backdrop variant="flat" />
        <Photo image={{ ...v, src: v.poster, kind: "image" }} durationSec={p.durationSec} drift={0.4} fit={sameShape ? "cover" : "contain"} />
      </>
    );
  }
  return (
    <>
      <Backdrop variant="radial" />
      {!sameShape && <Arcs size={Math.max(W, H)} count={5} gap={90} opacity={0.25} style={{ left: -Math.max(W, H) / 3, bottom: -Math.max(W, H) / 2 }} />}
      <video
        ref={ref}
        src={v.src}
        poster={v.poster}
        muted
        playsInline
        autoPlay
        preload="auto"
        onError={() => setFailed(true)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: sameShape ? "cover" : "contain" }}
      />
    </>
  );
}

/* ---------------- Arte pronta (nunca cortada nem esticada) ---------------- */

function ArtPiece({ p, ctx, W, H, pad }: TemplateProps) {
  const art = p.art!;
  if (art.native) {
    return (
      <>
        <div style={{ position: "absolute", inset: 0, background: "#000" }} />
        <M.img
          src={art.image.src}
          alt={art.image.alt}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }}
          draggable={false}
        />
      </>
    );
  }
  // Composição de adaptação: a arte inteira, centralizada, sobre fundo da marca.
  const horizontalStage = W > H;
  const boxW = horizontalStage ? (H - pad * 2) * (art.image.width / art.image.height) : W - pad * 2;
  const boxH = horizontalStage ? H - pad * 2 : (W - pad * 2) * (art.image.height / art.image.width);
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={horizontalStage ? 1100 : 1000} count={5} gap={80} opacity={0.3} style={horizontalStage ? { left: -420, bottom: -560 } : { left: W / 2 - 500, top: -640 }} rotate={horizontalStage ? 0 : 180} />
      <Arcs size={horizontalStage ? 1100 : 1000} count={5} gap={80} opacity={0.3} style={horizontalStage ? { right: -420, top: -560 } : { left: W / 2 - 500, bottom: -640 }} rotate={horizontalStage ? 180 : 0} />
      <M.img
        src={art.image.src}
        alt={art.image.alt}
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: EASE }}
        style={{
          position: "absolute",
          left: (W - Math.min(boxW, W - pad * 2)) / 2,
          top: (H - Math.min(boxH, H - pad * 2)) / 2,
          width: Math.min(boxW, W - pad * 2),
          height: Math.min(boxH, H - pad * 2),
          objectFit: "contain",
          borderRadius: 24,
          boxShadow: "0 40px 90px -40px rgba(0,0,0,.6)",
        }}
        draggable={false}
      />
      {horizontalStage && (
        <div style={{ position: "absolute", left: pad + 10, bottom: pad }}>
          <Logo ctx={ctx} white height={64} delay={0.8} />
        </div>
      )}
    </>
  );
}

/* ---------------- Personagem institucional ---------------- */

function Bubble({ c, size, delay }: { c: TemplateProps["p"]["content"]; size: number; delay: number }) {
  return (
    <M.div
      initial={{ opacity: 0, scale: 0.92, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      style={{
        background: "var(--card)",
        border: "1px solid var(--line)",
        borderRadius: 48,
        padding: size * 1.1,
        display: "flex",
        flexDirection: "column",
        gap: size * 0.5,
        boxShadow: "0 40px 80px -50px rgba(11,37,44,.5)",
      }}
    >
      {c.eyebrow && <Eyebrow delay={delay + 0.2}>{c.eyebrow}</Eyebrow>}
      <h2 style={{ ...display(size * 1.6, 600), color: "var(--cardfg)" }}>
        <RevealWords text={c.title} delay={delay + 0.3} stagger={0.04} />
      </h2>
      {c.body && (
        <FadeUp delay={delay + 1}>
          <p style={body(size)}>{c.body}</p>
        </FadeUp>
      )}
    </M.div>
  );
}

function CharacterImg({ p, style }: { p: TemplateProps["p"]; style: React.CSSProperties }) {
  return (
    <M.img
      src={p.primary!.src}
      alt={p.primary!.alt}
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.1, ease: EASE, delay: 0.2 }}
      style={{ position: "absolute", objectFit: "contain", objectPosition: "bottom", ...style }}
      draggable={false}
    />
  );
}

function CharacterH({ p, ctx, W, H, pad }: TemplateProps) {
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1100} count={5} gap={80} opacity={0.35} style={{ right: -140, bottom: -560 }} />
      <CharacterImg p={p} style={{ right: pad, bottom: 0, height: H * 0.94, width: W * 0.4 }} />
      <div style={{ position: "absolute", left: pad + 20, top: pad, bottom: pad, width: W * 0.5, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Bubble c={p.content} size={36} delay={0.6} />
      </div>
      <div style={{ position: "absolute", left: pad + 20, bottom: pad }}>
        <Logo ctx={ctx} white={isDark(p.theme)} height={60} delay={1} />
      </div>
    </>
  );
}

function CharacterV({ p, ctx, W, H, pad }: TemplateProps) {
  return (
    <>
      <Backdrop variant="radial" />
      <Arcs size={1100} count={5} gap={80} opacity={0.35} style={{ left: W / 2 - 550, bottom: -560 }} />
      <CharacterImg p={p} style={{ left: 0, right: 0, bottom: 0, height: H * 0.58, width: W }} />
      <div style={{ position: "absolute", left: pad + 10, right: pad + 10, top: pad + 90 }}>
        <Bubble c={p.content} size={38} delay={0.6} />
      </div>
    </>
  );
}

export const video: TemplateRender = { horizontal: VideoPiece, vertical: VideoPiece };
export const artePronta: TemplateRender = { horizontal: ArtPiece, vertical: ArtPiece };
export const personagem: TemplateRender = { horizontal: CharacterH, vertical: CharacterV };
