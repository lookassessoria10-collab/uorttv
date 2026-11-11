"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Palco de referência: o conteúdo é desenhado em 1920 × 1080 (ou 1080 × 1920) e escalado para a tela real,
 * preservando a proporção projetada. As sobras ficam na cor da marca, nunca em barras pretas ou rolagem.
 */
export function Stage({
  W,
  H,
  fit = "contain",
  rotation = 0,
  background = "#0B252C",
  children,
}: {
  W: number;
  H: number;
  fit?: "contain" | "cover";
  rotation?: 0 | 90 | 270;
  background?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const rotated = rotation === 90 || rotation === 270;
  let style: React.CSSProperties = { visibility: "hidden" };
  if (box && box.w > 0 && box.h > 0) {
    const availW = rotated ? box.h : box.w;
    const availH = rotated ? box.w : box.h;
    const s = fit === "cover" ? Math.max(availW / W, availH / H) : Math.min(availW / W, availH / H);
    const w = W * s;
    const h = H * s;
    // Centraliza; com rotação, gira em torno do centro do contêiner.
    style = {
      position: "absolute",
      width: W,
      height: H,
      left: (box.w - w) / 2,
      top: (box.h - h) / 2,
      transformOrigin: "0 0",
      transform: `scale(${s})`,
    };
    if (rotated) {
      style = {
        position: "absolute",
        width: W,
        height: H,
        left: box.w / 2,
        top: box.h / 2,
        transformOrigin: "0 0",
        transform: `rotate(${rotation}deg) scale(${s}) translate(${-W / 2}px, ${-H / 2}px)`,
      };
    }
  }

  return (
    <div ref={ref} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background }}>
      <div style={{ ...style, overflow: "hidden" }}>{children}</div>
    </div>
  );
}
