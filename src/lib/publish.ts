/**
 * Regras de publicação (funções puras, testáveis).
 *
 * A publicação parte do rascunho e atinge apenas o escopo escolhido: as telas selecionadas
 * (e suas playlists), opcionalmente as campanhas e opcionalmente as configurações institucionais.
 * Telas fora do escopo mantêm a programação publicada anteriormente.
 */
import type { ContentData, Media, Piece } from "@/types";
import { contentDataSchema } from "@/lib/schema";

export interface PublishScope {
  screenIds: string[];
  campaigns: boolean;
  settings: boolean;
}

export interface PublishCheck {
  errors: string[];
  warnings: string[];
  /** Peças compartilhadas com telas fora do escopo que também serão atualizadas. */
  sharedPieces: { piece: string; screens: string[] }[];
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function playlistIdsOf(data: ContentData, screenIds: Set<string>): Set<string> {
  const out = new Set<string>();
  for (const s of data.screens) {
    if (!screenIds.has(s.id)) continue;
    out.add(s.playlistId);
    s.scheduleRules.forEach((r) => out.add(r.playlistId));
  }
  return out;
}

export function mediaIdsOfPiece(p: Piece): string[] {
  const ids: (string | undefined)[] = [
    p.media.primary.mediaId,
    p.media.primary.horizontal?.mediaId,
    p.media.primary.vertical?.mediaId,
    p.media.secondary.mediaId,
    p.media.secondary.horizontal?.mediaId,
    p.media.secondary.vertical?.mediaId,
    p.media.artHorizontalId,
    p.media.artVerticalId,
    p.media.videoId,
    ...p.media.gallery.flatMap((g) => [g.mediaId, g.horizontal?.mediaId, g.vertical?.mediaId]),
  ];
  return ids.filter((x): x is string => Boolean(x));
}

export function mergeForPublish(published: ContentData, draft: ContentData, scope: PublishScope): ContentData {
  const scoped = new Set(scope.screenIds);

  const settings = scope.settings ? draft.settings : published.settings;
  const units = scope.settings ? draft.units : published.units;

  // Telas: as do escopo vêm do rascunho; as removidas no rascunho (e incluídas no escopo) saem.
  const draftScreens = new Map(draft.screens.map((s) => [s.id, s]));
  const screens = [
    ...published.screens.filter((s) => !scoped.has(s.id)),
    ...[...scoped].map((id) => draftScreens.get(id)).filter((s): s is NonNullable<typeof s> => Boolean(s)),
  ];

  // Playlists: as das telas do escopo vêm do rascunho; as demais telas mantêm as publicadas.
  const draftPlIds = playlistIdsOf(draft, scoped);
  const outsideScreens = new Set(screens.filter((s) => !scoped.has(s.id)).map((s) => s.id));
  const keepPlIds = playlistIdsOf({ ...published, screens: published.screens.filter((s) => outsideScreens.has(s.id)) }, outsideScreens);
  const playlists = [
    ...published.playlists.filter((p) => keepPlIds.has(p.id) && !draftPlIds.has(p.id)),
    ...draft.playlists.filter((p) => draftPlIds.has(p.id)),
  ];

  const campaigns = scope.campaigns ? draft.campaigns : published.campaigns;

  // Peças: as referenciadas por entidades vindas do rascunho usam a versão do rascunho.
  const fromDraft = new Set<string>();
  draft.playlists.filter((p) => draftPlIds.has(p.id)).forEach((p) => p.items.forEach((i) => fromDraft.add(i.pieceId)));
  if (scope.campaigns) draft.campaigns.forEach((c) => c.pieceIds.forEach((id) => fromDraft.add(id)));

  const needed = new Set<string>();
  playlists.forEach((p) => p.items.forEach((i) => needed.add(i.pieceId)));
  campaigns.forEach((c) => c.pieceIds.forEach((id) => needed.add(id)));

  const dPieces = new Map(draft.pieces.map((p) => [p.id, p]));
  const pPieces = new Map(published.pieces.map((p) => [p.id, p]));
  const pieces: Piece[] = [];
  for (const id of needed) {
    const p = fromDraft.has(id) ? dPieces.get(id) ?? pPieces.get(id) : pPieces.get(id) ?? dPieces.get(id);
    if (p) pieces.push(p);
  }

  // Mídias: as usadas pelas peças, logotipos e convênios.
  const mediaNeeded = new Set<string>();
  pieces.forEach((p) => mediaIdsOfPiece(p).forEach((m) => mediaNeeded.add(m)));
  [settings.brand.logoColorId, settings.brand.logoWhiteId, ...settings.insurers.map((i) => i.logoMediaId)].forEach(
    (m) => m && mediaNeeded.add(m),
  );
  const dMedia = new Map(draft.media.map((m) => [m.id, m]));
  const pMedia = new Map(published.media.map((m) => [m.id, m]));
  const media: Media[] = [];
  for (const id of mediaNeeded) {
    const m = dMedia.get(id) ?? pMedia.get(id);
    if (m) media.push(m);
    // Pôster de vídeo
    if (m?.posterId) {
      const poster = dMedia.get(m.posterId) ?? pMedia.get(m.posterId);
      if (poster && !media.some((x) => x.id === poster.id)) media.push(poster);
    }
  }

  return { schemaVersion: draft.schemaVersion, settings, units, screens, playlists, pieces, campaigns, media };
}

export function checkPublish(published: ContentData, draft: ContentData, scope: PublishScope, existingFiles?: Set<string>): PublishCheck {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!scope.screenIds.length && !scope.campaigns && !scope.settings) errors.push("Selecione ao menos uma tela, as campanhas ou as configurações.");

  const merged = mergeForPublish(published, draft, scope);
  const parsed = contentDataSchema.safeParse(merged);
  if (!parsed.success) {
    for (const issue of parsed.error.issues.slice(0, 8)) errors.push(`Dado inválido em ${issue.path.join(".")}: ${issue.message}`);
  }

  const pieceIds = new Set(merged.pieces.map((p) => p.id));
  const mediaById = new Map(merged.media.map((m) => [m.id, m]));
  const units = new Set(merged.units.map((u) => u.id));
  const playlists = new Set(merged.playlists.map((p) => p.id));

  const slugs = new Map<string, string>();
  for (const s of merged.screens) {
    if (slugs.has(s.slug)) errors.push(`Endereço /tv/${s.slug} usado por duas telas.`);
    slugs.set(s.slug, s.id);
    if (!units.has(s.unitId)) errors.push(`Tela "${s.name}": unidade inexistente.`);
    if (!playlists.has(s.playlistId)) errors.push(`Tela "${s.name}": playlist inexistente.`);
  }
  for (const pl of merged.playlists) {
    for (const i of pl.items) if (!pieceIds.has(i.pieceId)) errors.push(`Playlist "${pl.name}": peça "${i.pieceId}" não existe.`);
    if (!pl.items.some((i) => !i.hidden)) warnings.push(`Playlist "${pl.name}" não tem peças visíveis.`);
  }
  for (const c of merged.campaigns) {
    if (c.endDate < c.startDate) errors.push(`Campanha "${c.name}": data final anterior à inicial.`);
    for (const id of c.pieceIds) if (!pieceIds.has(id)) errors.push(`Campanha "${c.name}": peça "${id}" não existe.`);
  }

  // Aprovação: peças clínicas novas ou alteradas precisam estar aprovadas.
  const pubPieces = new Map(published.pieces.map((p) => [p.id, p]));
  for (const p of merged.pieces) {
    const changed = !same(p, pubPieces.get(p.id));
    if (changed && p.approval.requiresApproval && p.approval.status !== "aprovado") {
      errors.push(`"${p.name}" é um conteúdo clínico e precisa ser aprovado (com responsável pela revisão) antes de publicar.`);
    }
    if (changed && p.approval.status === "reprovado") errors.push(`"${p.name}" está reprovada.`);
    for (const mid of mediaIdsOfPiece(p)) {
      const m = mediaById.get(mid);
      if (!m) errors.push(`"${p.name}" usa a mídia "${mid}", que não existe.`);
      else if (m.authorization === "restrita") errors.push(`"${p.name}" usa a mídia restrita "${m.name}".`);
      else if (changed && m.authorization === "pendente") warnings.push(`"${p.name}": autorização de uso da mídia "${m.name}" ainda pendente.`);
    }
  }

  if (existingFiles) {
    for (const m of merged.media) {
      if (!existingFiles.has(`public/${m.file}`)) errors.push(`Arquivo da mídia "${m.name}" não encontrado no repositório (${m.file}).`);
    }
  }

  // Peças compartilhadas: avisa quando uma peça alterada também aparece em telas fora do escopo.
  const scoped = new Set(scope.screenIds);
  const sharedPieces: PublishCheck["sharedPieces"] = [];
  const draftPieces = new Map(draft.pieces.map((p) => [p.id, p]));
  for (const s of merged.screens.filter((x) => !scoped.has(x.id))) {
    const pl = merged.playlists.find((p) => p.id === s.playlistId);
    for (const i of pl?.items ?? []) {
      const d = draftPieces.get(i.pieceId);
      const pub = pubPieces.get(i.pieceId);
      if (d && pub && !same(d, pub) && merged.pieces.find((p) => p.id === d.id && same(p, d))) {
        const entry = sharedPieces.find((x) => x.piece === d.name);
        if (entry) entry.screens.push(s.name);
        else sharedPieces.push({ piece: d.name, screens: [s.name] });
      }
    }
  }
  for (const sp of sharedPieces) warnings.push(`A peça "${sp.piece}" também será atualizada em: ${sp.screens.join(", ")}.`);

  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)], sharedPieces };
}

/** Diferenças resumidas entre rascunho e publicado (para o painel). */
export function draftDiffSummary(published: ContentData, draft: ContentData) {
  const diff = <T extends { id: string }>(a: T[], b: T[]) => {
    const A = new Map(a.map((x) => [x.id, x]));
    const B = new Map(b.map((x) => [x.id, x]));
    let added = 0,
      changed = 0,
      removed = 0;
    for (const [id, x] of B) {
      if (!A.has(id)) added++;
      else if (!same(A.get(id), x)) changed++;
    }
    for (const id of A.keys()) if (!B.has(id)) removed++;
    return { added, changed, removed, total: added + changed + removed };
  };
  return {
    pieces: diff(published.pieces, draft.pieces),
    playlists: diff(published.playlists, draft.playlists),
    screens: diff(published.screens, draft.screens),
    campaigns: diff(published.campaigns, draft.campaigns),
    settings: !same(published.settings, draft.settings) || !same(published.units, draft.units),
    changedScreenIds: draft.screens
      .filter((s) => {
        const p = published.screens.find((x) => x.id === s.id);
        if (!p || !same(p, s)) return true;
        const ids = playlistIdsOf(draft, new Set([s.id]));
        for (const id of ids) {
          const dp = draft.playlists.find((x) => x.id === id);
          const pp = published.playlists.find((x) => x.id === id);
          if (!same(dp, pp)) return true;
          for (const it of dp?.items ?? []) {
            if (!same(draft.pieces.find((x) => x.id === it.pieceId), published.pieces.find((x) => x.id === it.pieceId))) return true;
          }
        }
        return false;
      })
      .map((s) => s.id),
  };
}
