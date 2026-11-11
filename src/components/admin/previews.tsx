"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ContentData, Orientation, Piece } from "@/types";
import { buildContext, buildPieceManifest, renderProblem, resolvePiece } from "@/lib/manifest";
import { adminMediaUrl } from "@/lib/media-url";
import { PieceView } from "@/components/player/Slide";
import { TvPlayer } from "@/components/player/TvPlayer";
import { StaticRender } from "@/components/player/m";
import { cn } from "@/lib/utils";

/** Moldura de TV (16:9 ou 9:16). */
export function TvFrame({ orientation, children, className, bare }: { orientation: Orientation; children: ReactNode; className?: string; bare?: boolean }) {
  return (
    <div className={cn("relative", className)}>
      <div
        className={cn("relative overflow-hidden", bare ? "rounded-lg" : "rounded-[14px] border-[6px] border-[#141a1c] bg-[#141a1c] shadow-[0_24px_50px_-28px_rgba(11,37,44,.6)]")}
        style={{ aspectRatio: orientation === "horizontal" ? "16 / 9" : "9 / 16" }}
      >
        <div className="absolute inset-0">{children}</div>
      </div>
      {!bare && orientation === "horizontal" && <div className="mx-auto h-2 w-1/5 rounded-b-md bg-[#20282b]" />}
    </div>
  );
}

/** Escala um palco fixo (1920×1080 / 1080×1920) para a largura disponível. */
function Scaled({ orientation, children }: { orientation: Orientation; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const W = orientation === "horizontal" ? 1920 : 1080;
  const H = orientation === "horizontal" ? 1080 : 1920;
  const s = w / W;
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      {w > 0 && <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${s})`, transformOrigin: "0 0" }}>{children}</div>}
    </div>
  );
}

/** Miniatura estática de uma peça (mesmos templates do player, sem movimento). */
export function PieceThumb({ piece, data, orientation, className }: { piece: Piece; data: ContentData; orientation: Orientation; className?: string }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const rendered = useMemo(() => {
    if (!visible) return null;
    const rp = resolvePiece(piece, orientation, data, adminMediaUrl, { showQr: true });
    const ctx = buildContext(data, data.units.find((u) => u.id === data.settings.mainUnitId), adminMediaUrl);
    return { rp, ctx, problem: renderProblem(rp) };
  }, [visible, piece, orientation, data]);
  const W = orientation === "horizontal" ? 1920 : 1080;
  const H = orientation === "horizontal" ? 1080 : 1920;
  return (
    <div ref={ref} className={cn("relative overflow-hidden rounded-lg bg-petrol", className)} style={{ aspectRatio: orientation === "horizontal" ? "16/9" : "9/16" }}>
      {rendered &&
        (rendered.problem ? (
          <div className="absolute inset-0 flex items-center justify-center p-2 text-center text-[11px] font-medium text-white/80">{rendered.problem}</div>
        ) : (
          <StaticRender.Provider value={true}>
            <Scaled orientation={orientation}>
              <PieceView piece={rendered.rp} ctx={rendered.ctx} orientation={orientation} W={W} H={H} durationSec={0.01} />
            </Scaled>
          </StaticRender.Provider>
        ))}
    </div>
  );
}

/** Prévia animada de uma peça, usando o mesmo motor do player. */
export function PiecePlayer({ piece, data, orientation, replayKey = 0 }: { piece: Piece; data: ContentData; orientation: Orientation; replayKey?: number }) {
  const manifest = useMemo(() => buildPieceManifest(data, piece, orientation, adminMediaUrl), [data, piece, orientation]);
  const empty = Object.keys(manifest.pieces).length === 0;
  return (
    <TvFrame orientation={orientation}>
      {empty ? (
        <div className="absolute inset-0 flex items-center justify-center bg-petrol p-4 text-center text-[13px] text-white/80">
          {manifest.warnings[0] ?? "Peça sem conteúdo exibível."}
        </div>
      ) : (
        <TvPlayer key={`${replayKey}-${orientation}`} manifest={manifest} adoptImmediately fit="contain" />
      )}
    </TvFrame>
  );
}
