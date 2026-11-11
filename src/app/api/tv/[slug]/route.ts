import { getDeployedStore } from "@/lib/server/content";
import { buildManifest, findScreen } from "@/lib/manifest";

export const dynamic = "force-dynamic";

/** Manifesto público da tela: somente dados PUBLICADOS. Rascunhos nunca chegam aqui. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const store = await getDeployedStore();
  const screen = findScreen(store.data, slug);
  if (!screen) return Response.json({ error: "Tela não encontrada" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const manifest = buildManifest(store.data, screen, { kind: "published", version: store.version, versionId: store.versionId });
  return Response.json(manifest, { headers: { "Cache-Control": "no-store", "X-UORT-Version": store.versionId } });
}
