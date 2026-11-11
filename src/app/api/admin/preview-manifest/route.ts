import { adminRoute, json } from "@/lib/server/guard";
import { getDrafts } from "@/lib/server/content";
import { buildManifest, findScreen } from "@/lib/manifest";
import { adminMediaUrl } from "@/lib/media-url";

export const dynamic = "force-dynamic";

/** Manifesto do RASCUNHO (somente para o painel, exige login). */
export const GET = adminRoute(async (req) => {
  const slug = req.nextUrl.searchParams.get("screen") ?? "";
  const drafts = await getDrafts();
  const screen = findScreen(drafts.data, slug);
  if (!screen) return json({ error: "Tela não encontrada no rascunho." }, 404);
  return json(
    buildManifest(drafts.data, screen, { kind: "draft", version: drafts.revision, versionId: `rascunho-${drafts.revision}`, mediaUrl: adminMediaUrl }),
  );
});
