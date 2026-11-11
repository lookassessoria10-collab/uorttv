import type { Metadata } from "next";
import { PublicPlayer } from "@/components/player/PublicPlayer";
import { getDeployedStore } from "@/lib/server/content";
import { buildManifest, findScreen, resolvePiece } from "@/lib/manifest";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: `TV ${slug}` };
}

/**
 * Player público. Abre direto em reprodução, sem login e sem controles.
 * ?draft=1 exibe o RASCUNHO (somente com sessão administrativa ativa).
 */
export default async function TvPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ draft?: string; estatico?: string; peca?: string }> }) {
  const { slug } = await params;
  const { draft, estatico, peca } = await searchParams;
  // ?estatico=1: sem animações (navegadores de TV muito limitados ou diagnóstico).
  const still = estatico === "1";
  if (draft === "1") return <PublicPlayer slug={slug} initial={null} draft still={still} />;

  const store = await getDeployedStore();
  const screen = findScreen(store.data, slug);
  const manifest = screen ? buildManifest(store.data, screen, { kind: "published", version: store.version, versionId: store.versionId }) : null;
  // ?peca=<id>: repete somente uma peça publicada (conferência de instalação e diagnóstico).
  const source = peca ? store.data.pieces.find((x) => x.id === peca) : undefined;
  if (manifest && screen && source) {
    const p = resolvePiece(source, screen.orientation, store.data, (m) => `/${m.file}`, { showQr: screen.playback.showQr });
    manifest.pieces[source.id] = p;
    manifest.defaultPlaylist = { ...manifest.defaultPlaylist, items: [{ uid: `so-${source.id}`, pieceId: source.id, durationSec: p.durationSec, transition: p.transition, priority: "normal" }] };
    manifest.scheduleRules = [];
    manifest.campaigns = [];
    manifest.versionId = `${manifest.versionId}-peca-${peca}`;
  }
  return (
    <>
      <style>{`html,body{overflow:hidden;background:#0B252C;margin:0}`}</style>
      <PublicPlayer slug={slug} initial={manifest} still={still} pinned={Boolean(source)} />
    </>
  );
}
