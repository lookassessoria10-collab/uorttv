import { createHash } from "node:crypto";
import { z } from "zod";
import sharp from "sharp";
import { adminRoute, json } from "@/lib/server/guard";
import { saveDrafts } from "@/lib/server/content";
import { env } from "@/lib/server/env";
import { contentDataSchema, mediaAuthorizationSchema, mediaCategorySchema } from "@/lib/schema";
import type { Media } from "@/types";
import { slugify, uniqueId } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Upload de mídias. Grava os arquivos e o rascunho atualizado em UM commit.
 * Na Vercel, cada requisição aceita no máximo ~4,5 MB: o painel otimiza as imagens no navegador
 * (WebP) e envia os arquivos em lotes. Vídeos maiores exigem armazenamento de objetos (ver README).
 */
const IMAGE_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };
const MAX_IMAGE = 4 * 1024 * 1024;
const MAX_VIDEO = env.onVercel ? 4 * 1024 * 1024 : 60 * 1024 * 1024;

const metaSchema = z.object({
  name: z.string().min(1).max(140),
  category: mediaCategorySchema,
  alt: z.string().max(300).default(""),
  origin: z.string().max(300).default(""),
  authorization: mediaAuthorizationSchema,
  authorizationNotes: z.string().max(500).default(""),
  illustrative: z.boolean().default(false),
  tags: z.array(z.string().max(40)).max(20).default([]),
  specialties: z.array(z.string().max(60)).max(20).default([]),
  campaignIds: z.array(z.string().max(80)).max(20).default([]),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  durationSec: z.number().positive().max(600).optional(),
});

function isMp4(b: Buffer) {
  return b.length > 12 && b.toString("ascii", 4, 8) === "ftyp";
}
function isWebm(b: Buffer) {
  return b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
}

export const POST = adminRoute(async (req, user) => {
  const form = await req.formData();
  const baseRevision = Number(form.get("baseRevision"));
  const dataRaw = form.get("data");
  if (!Number.isInteger(baseRevision) || typeof dataRaw !== "string") return json({ error: "Requisição incompleta." }, 400);
  const parsedData = contentDataSchema.safeParse(JSON.parse(dataRaw));
  if (!parsedData.success) return json({ error: "Rascunho inválido: recarregue a página." }, 400);
  const data = parsedData.data;

  const files = form.getAll("files").filter((f): f is File => typeof f !== "string");
  const metas = form.getAll("meta").map((m) => (typeof m === "string" ? JSON.parse(m) : null));
  if (!files.length || files.length !== metas.length) return json({ error: "Nenhum arquivo recebido." }, 400);
  if (files.length > 12) return json({ error: "Envie no máximo 12 arquivos por vez." }, 400);

  const created: Media[] = [];
  const repoFiles: { path: string; content: Buffer }[] = [];
  const taken = new Set(data.media.map((m) => m.id));

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const meta = metaSchema.safeParse(metas[i]);
    if (!meta.success) return json({ error: `Dados do arquivo "${file.name}" inválidos.` }, 400);
    const buf = Buffer.from(await file.arrayBuffer());
    const type = file.type;
    let ext = IMAGE_TYPES[type] ?? VIDEO_TYPES[type];
    if (!ext) return json({ error: `Formato não aceito em "${file.name}". Use WebP, JPEG, PNG, MP4 ou WebM.` }, 415);
    const kind: Media["kind"] = IMAGE_TYPES[type] ? "image" : "video";
    if (kind === "image" && buf.length > MAX_IMAGE) return json({ error: `"${file.name}" excede 4 MB.` }, 413);
    if (kind === "video" && buf.length > MAX_VIDEO)
      return json({ error: `"${file.name}" excede ${Math.round(MAX_VIDEO / 1024 / 1024)} MB. Comprima o vídeo ou configure armazenamento de objetos.` }, 413);

    let width = meta.data.width ?? 0;
    let height = meta.data.height ?? 0;
    if (kind === "image") {
      try {
        const m = await sharp(buf).metadata();
        if (!m.width || !m.height) throw new Error();
        width = m.width;
        height = m.height;
        if (m.format === "jpeg") ext = "jpg";
        else if (m.format === "png" || m.format === "webp") ext = m.format;
        else throw new Error();
      } catch {
        return json({ error: `"${file.name}" não é uma imagem válida.` }, 415);
      }
    } else {
      if (!(isMp4(buf) || isWebm(buf))) return json({ error: `"${file.name}" não é um vídeo MP4/WebM válido.` }, 415);
      if (!width || !height) return json({ error: `Não foi possível ler as dimensões de "${file.name}".` }, 400);
    }

    const hash = createHash("sha256").update(buf).digest("hex").slice(0, 10);
    const base = slugify(meta.data.name) || "midia";
    const id = uniqueId(base, taken);
    taken.add(id);
    const filePath = `media/${base.slice(0, 40)}-${hash}.${ext}`;
    const orientation = width > height * 1.05 ? "horizontal" : height > width * 1.05 ? "vertical" : "quadrada";
    created.push({
      id,
      name: meta.data.name,
      kind,
      file: filePath,
      mime: type,
      width,
      height,
      bytes: buf.length,
      durationSec: meta.data.durationSec,
      category: meta.data.category,
      tags: meta.data.tags,
      orientation,
      alt: meta.data.alt,
      origin: meta.data.origin,
      authorization: meta.data.authorization,
      authorizationNotes: meta.data.authorizationNotes,
      illustrative: meta.data.illustrative,
      campaignIds: meta.data.campaignIds,
      specialties: meta.data.specialties,
      archived: false,
      createdAt: new Date().toISOString(),
      createdBy: user,
    });
    repoFiles.push({ path: `public/${filePath}`, content: buf });
  }

  const next = { ...data, media: [...data.media, ...created] };
  const doc = await saveDrafts(next, baseRevision, user, repoFiles, `UORT TV: ${created.length} mídia(s) enviada(s) por ${user}`);
  return json({ drafts: doc, created });
});
