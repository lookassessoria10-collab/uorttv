import { NextResponse } from "next/server";
import { getRepository } from "@/lib/server/repository";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", mp4: "video/mp4", webm: "video/webm" };

/**
 * Contingência para /media/* (via rewrite "fallback" em next.config.ts).
 * Em servidor local (`next start`), arquivos enviados depois da inicialização não entram
 * na lista de arquivos estáticos; esta rota os serve direto do disco.
 * Na Vercel as mídias chegam junto com a implantação e esta rota não é usada.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const repo = getRepository();
  if (repo.mode !== "local" || !/^[a-zA-Z0-9._-]+$/.test(file)) return new NextResponse("Não encontrado", { status: 404 });
  const buf = await repo.readBinary(`public/media/${file}`);
  if (!buf) return new NextResponse("Não encontrado", { status: 404 });
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  return new NextResponse(new Uint8Array(buf), {
    headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
