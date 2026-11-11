import { NextResponse, type NextRequest } from "next/server";
import { adminRoute } from "@/lib/server/guard";
import { getRepository } from "@/lib/server/repository";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  mp4: "video/mp4",
  webm: "video/webm",
};

// Pequeno cache em memória para não consultar o GitHub a cada miniatura.
const cache = new Map<string, Buffer>();
let cacheBytes = 0;

export const GET = adminRoute<{ params: Promise<{ path: string[] }> }>(async (_req: NextRequest, _user, ctx) => {
  const { path } = await ctx.params;
  const name = path.join("/");
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) return new NextResponse("Arquivo inválido", { status: 400 });
  let buf = cache.get(name) ?? null;
  if (!buf) {
    buf = await getRepository().readBinary(`public/media/${name}`);
    if (!buf) return new NextResponse("Não encontrado", { status: 404 });
    if (buf.length < 8 * 1024 * 1024) {
      cache.set(name, buf);
      cacheBytes += buf.length;
      if (cacheBytes > 120 * 1024 * 1024) {
        cache.clear();
        cacheBytes = 0;
      }
    }
  }
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      // Nomes com hash de conteúdo: o arquivo nunca muda.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
});
