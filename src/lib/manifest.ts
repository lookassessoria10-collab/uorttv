/**
 * Constrói o manifesto que o player reproduz, a partir dos dados publicados (ou do rascunho, na prévia).
 *
 * O mesmo código roda no servidor (rota pública /api/tv/[tela]) e no navegador (prévia do painel),
 * garantindo que a pré-visualização use exatamente o mesmo mecanismo do player.
 */
import type {
  ContentData,
  InstitutionalContext,
  ManifestItem,
  ManifestPlaylist,
  Media,
  MediaSlot,
  Orientation,
  Piece,
  PlayerManifest,
  Playlist,
  RenderPiece,
  ResolvedImage,
  Screen,
  Settings,
  Unit,
} from "@/types";

export type MediaUrlFn = (m: Media) => string;
export const publicMediaUrl: MediaUrlFn = (m) => `/${m.file}`;

export function whatsappLink(settings: Settings): string {
  const n = settings.contact.whatsappNumber;
  const msg = settings.contact.whatsappMessage;
  return `https://wa.me/${n}${msg ? `?text=${encodeURIComponent(msg)}` : ""}`;
}

export function unitAddressLines(unit?: Unit): string[] {
  if (!unit) return [];
  const l1 = [unit.building].filter(Boolean).join("");
  const l2 = [unit.street, unit.complement].filter(Boolean).join(", ");
  const l3 = [unit.district, [unit.city, unit.state].filter(Boolean).join(" - ")].filter(Boolean).join(", ");
  return [l1, l2, l3].filter(Boolean);
}

export function medicalLine(settings: Settings): string {
  const m = settings.medical;
  if (!m.showOnPieces) return "";
  const director = [
    m.technicalDirector && `Diretor técnico: ${m.technicalDirector}`,
    m.technicalDirectorCrm,
    m.technicalDirectorRqe,
  ]
    .filter(Boolean)
    .join(" · ");
  return [m.clinicRegistration, director].filter(Boolean).join(" · ");
}

export function buildContext(data: ContentData, unit: Unit | undefined, mediaUrl: MediaUrlFn): InstitutionalContext {
  const s = data.settings;
  const byId = new Map(data.media.map((m) => [m.id, m]));
  const url = (id?: string) => {
    const m = id ? byId.get(id) : undefined;
    return m ? mediaUrl(m) : undefined;
  };
  const addrUnit = unit?.addressConfirmed ? unit : data.units.find((u) => u.id === s.mainUnitId && u.addressConfirmed);
  return {
    clinicName: s.clinic.name,
    shortName: s.clinic.shortName,
    tagline: s.clinic.tagline,
    institutionalMessage: s.clinic.institutionalMessage,
    phone: s.contact.phone,
    whatsapp: s.contact.whatsapp,
    whatsappUrl: whatsappLink(s),
    siteUrl: s.links.site,
    schedulingUrl: s.links.scheduling,
    address: { lines: unitAddressLines(addrUnit), confirmed: Boolean(addrUnit) },
    urgentCare: s.urgentCare,
    appointments: s.appointments,
    insurers: s.insurers.filter((i) => i.active).map((i) => ({ id: i.id, name: i.name, logo: url(i.logoMediaId) })),
    insurerNote: s.insurerNote,
    medicalLine: medicalLine(s),
    logoColor: url(s.brand.logoColorId) ?? "/brand/uort-logo.png",
    logoWhite: url(s.brand.logoWhiteId) ?? "/brand/uort-logo-branco.png",
    colors: s.brand.colors,
    fonts: s.brand.fonts,
    contingency: s.contingency,
    timezone: unit?.timezone || s.playback.timezone,
  };
}

function resolveImage(
  slot: MediaSlot | undefined,
  o: Orientation,
  byId: Map<string, Media>,
  mediaUrl: MediaUrlFn,
  warnings: string[],
  label: string,
): ResolvedImage | undefined {
  if (!slot) return undefined;
  const over = slot[o];
  const id = over?.mediaId ?? slot.mediaId;
  if (!id) return undefined;
  const m = byId.get(id);
  if (!m) {
    warnings.push(`${label}: mídia "${id}" não encontrada.`);
    return undefined;
  }
  if (m.authorization === "restrita") {
    warnings.push(`${label}: mídia "${m.name}" está marcada como restrita e não será exibida.`);
    return undefined;
  }
  return toResolved(m, mediaUrl, byId, over?.focal ?? slot.focal, over?.zoom ?? slot.zoom);
}

function toResolved(
  m: Media,
  mediaUrl: MediaUrlFn,
  byId: Map<string, Media>,
  focal = { x: 50, y: 50 },
  zoom = 1,
): ResolvedImage {
  const poster = m.posterId ? byId.get(m.posterId) : undefined;
  return {
    src: mediaUrl(m),
    width: m.width,
    height: m.height,
    alt: m.alt || m.name,
    focal,
    zoom,
    kind: m.kind,
    poster: poster ? mediaUrl(poster) : undefined,
    durationSec: m.durationSec,
  };
}

export function resolveQrUrl(piece: Piece, settings: Settings): string | undefined {
  const qr = piece.content.qr;
  if (!qr?.enabled) return undefined;
  switch (qr.target) {
    case "whatsapp":
      return settings.contact.whatsappNumber ? whatsappLink(settings) : undefined;
    case "site":
      return settings.links.site || undefined;
    case "agendamento":
      return settings.links.scheduling || undefined;
    case "custom":
      return qr.url && /^https?:\/\//.test(qr.url) ? qr.url : undefined;
  }
}

/** Requisitos mínimos para uma peça ser reproduzida. */
export function renderProblem(p: RenderPiece): string | null {
  switch (p.template) {
    case "arte-pronta":
      return p.art ? null : "arte pronta sem arquivo";
    case "video":
      return p.video ? null : "vídeo sem arquivo";
    case "personagem":
      return p.primary ? null : "personagem oficial ainda não disponível";
    case "institucional":
      return p.gallery.length || p.primary ? null : "sem fotografias";
    default:
      return null;
  }
}

export function resolvePiece(
  piece: Piece,
  o: Orientation,
  data: ContentData,
  mediaUrl: MediaUrlFn,
  opts: { showQr: boolean; defaultDuration?: number },
  warnings: string[] = [],
): RenderPiece {
  const byId = new Map(data.media.map((m) => [m.id, m]));
  const label = piece.name;
  const primary = resolveImage(piece.media.primary, o, byId, mediaUrl, warnings, label);
  const secondary = resolveImage(piece.media.secondary, o, byId, mediaUrl, warnings, label);
  const gallery = piece.media.gallery
    .map((s) => resolveImage(s, o, byId, mediaUrl, warnings, label))
    .filter((x): x is ResolvedImage => Boolean(x));

  let art: RenderPiece["art"];
  const artNativeId = o === "horizontal" ? piece.media.artHorizontalId : piece.media.artVerticalId;
  const artOtherId = o === "horizontal" ? piece.media.artVerticalId : piece.media.artHorizontalId;
  const artNative = artNativeId ? byId.get(artNativeId) : undefined;
  const artOther = artOtherId ? byId.get(artOtherId) : undefined;
  if (artNative) art = { image: toResolved(artNative, mediaUrl, byId), native: true };
  else if (artOther) art = { image: toResolved(artOther, mediaUrl, byId), native: false };

  const vid = piece.media.videoId ? byId.get(piece.media.videoId) : undefined;
  const video = vid && vid.kind === "video" ? toResolved(vid, mediaUrl, byId) : undefined;

  let duration = piece.durationSec || opts.defaultDuration || 8;
  if (video && piece.media.useVideoDuration && video.durationSec) duration = Math.ceil(video.durationSec);

  const qrUrl = opts.showQr ? resolveQrUrl(piece, data.settings) : undefined;
  const rp: RenderPiece = {
    id: piece.id,
    name: piece.name,
    template: piece.template,
    variant: piece.variant,
    theme: piece.theme,
    accentColor: piece.accentColor,
    backgroundColor: piece.backgroundColor,
    content: piece.content,
    primary,
    secondary,
    gallery,
    art,
    video,
    qrUrl,
    durationSec: duration,
    transition: piece.transition,
    assets: [],
  };
  const assets = new Set<string>();
  for (const img of [primary, secondary, ...gallery, art?.image]) if (img) assets.add(img.src);
  if (video) {
    assets.add(video.src);
    if (video.poster) assets.add(video.poster);
  }
  if (piece.template === "convenios") {
    for (const i of data.settings.insurers) {
      const m = i.active && i.logoMediaId ? byId.get(i.logoMediaId) : undefined;
      if (m) assets.add(mediaUrl(m));
    }
  }
  rp.assets = [...assets];
  return rp;
}

export interface BuildOptions {
  kind: "published" | "draft";
  version: number;
  versionId: string;
  mediaUrl?: MediaUrlFn;
  /** Força a orientação (prévia do painel). */
  orientation?: Orientation;
}

export function findScreen(data: ContentData, idOrSlug: string): Screen | undefined {
  return data.screens.find((s) => s.slug === idOrSlug) ?? data.screens.find((s) => s.id === idOrSlug);
}

export function buildManifest(data: ContentData, screen: Screen, opts: BuildOptions): PlayerManifest {
  const mediaUrl = opts.mediaUrl ?? publicMediaUrl;
  const orientation = opts.orientation ?? screen.orientation;
  const unit = data.units.find((u) => u.id === screen.unitId);
  const warnings: string[] = [];
  const context = buildContext(data, unit, mediaUrl);
  const pieceById = new Map(data.pieces.map((p) => [p.id, p]));
  const pieces: Record<string, RenderPiece> = {};
  const defaults = data.settings.playback;

  const usePiece = (id: string): boolean => {
    if (pieces[id]) return true;
    const p = pieceById.get(id);
    if (!p) {
      warnings.push(`Peça "${id}" não existe mais.`);
      return false;
    }
    if (p.archived) return false;
    if (!p.orientations.includes(orientation)) return false;
    const rp = resolvePiece(p, orientation, data, mediaUrl, { showQr: screen.playback.showQr, defaultDuration: defaults.defaultDurationSec }, warnings);
    const problem = renderProblem(rp);
    if (problem) {
      warnings.push(`${p.name}: ${problem}.`);
      return false;
    }
    pieces[id] = rp;
    return true;
  };

  const toItems = (pl: Playlist): ManifestItem[] =>
    pl.items
      .filter((i) => !i.hidden && usePiece(i.pieceId))
      .map((i) => ({
        uid: i.uid,
        pieceId: i.pieceId,
        durationSec: i.durationSec ?? pieces[i.pieceId].durationSec,
        transition: i.transition ?? pieces[i.pieceId].transition ?? defaults.defaultTransition,
        priority: i.priority,
      }));

  const toPlaylist = (pl?: Playlist): ManifestPlaylist =>
    pl ? { id: pl.id, name: pl.name, items: toItems(pl) } : { id: "vazia", name: "Sem playlist", items: [] };

  const defaultPlaylist = toPlaylist(data.playlists.find((p) => p.id === screen.playlistId));
  if (!defaultPlaylist.items.length) warnings.push("A playlist padrão desta tela não tem peças exibíveis.");

  const playlists: Record<string, ManifestPlaylist> = {};
  for (const rule of screen.scheduleRules) {
    if (!playlists[rule.playlistId]) playlists[rule.playlistId] = toPlaylist(data.playlists.find((p) => p.id === rule.playlistId));
  }

  const campaigns = data.campaigns
    .filter(
      (c) =>
        c.orientations.includes(orientation) &&
        (c.unitIds.length === 0 || c.unitIds.includes(screen.unitId)) &&
        (c.screenIds.length === 0 || c.screenIds.includes(screen.id)),
    )
    .map((c) => ({
      id: c.id,
      name: c.name,
      startDate: c.startDate,
      endDate: c.endDate,
      dailyStart: c.dailyStart,
      dailyEnd: c.dailyEnd,
      weekdays: c.weekdays,
      enabled: c.enabled,
      priority: c.priority,
      mode: c.mode,
      interval: c.interval,
      items: c.pieceIds
        .filter((id) => usePiece(id))
        .map((id) => ({
          uid: `camp-${c.id}-${id}`,
          pieceId: id,
          durationSec: pieces[id].durationSec,
          transition: pieces[id].transition,
          priority: "normal" as const,
        })),
    }));

  const assets = new Set<string>();
  for (const p of Object.values(pieces)) p.assets.forEach((a) => assets.add(a));
  if (context.logoColor) assets.add(context.logoColor);
  if (context.logoWhite) assets.add(context.logoWhite);

  return {
    kind: opts.kind,
    version: opts.version,
    versionId: opts.versionId,
    generatedAt: new Date().toISOString(),
    screen: {
      id: screen.id,
      slug: screen.slug,
      name: screen.name,
      orientation,
      resolution: screen.resolution,
      status: screen.status,
      refreshIntervalSec: screen.refreshIntervalSec,
      playback: screen.playback,
      unitName: unit?.name ?? "",
    },
    timezone: context.timezone,
    context,
    pieces,
    defaultPlaylist,
    playlists,
    scheduleRules: screen.scheduleRules,
    campaigns,
    assets: [...assets],
    warnings,
  };
}

/** Manifesto avulso de uma única peça (editor de peças). */
export function buildPieceManifest(data: ContentData, piece: Piece, orientation: Orientation, mediaUrl: MediaUrlFn): PlayerManifest {
  const fakeScreen: Screen = {
    id: "previa",
    slug: "previa",
    name: "Prévia",
    unitId: data.settings.mainUnitId,
    location: "",
    orientation,
    resolution: orientation === "horizontal" ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 },
    playlistId: "previa",
    scheduleRules: [],
    status: "ativa",
    refreshIntervalSec: 120,
    playback: { showQr: true, showProgress: false, safeAreaPct: 4, dailyReloadHour: -1, fit: "contain", rotation: 0 },
    notes: "",
  };
  const d: ContentData = {
    ...data,
    pieces: [...data.pieces.filter((p) => p.id !== piece.id), { ...piece, archived: false, orientations: ["horizontal", "vertical"] }],
    playlists: [
      {
        id: "previa",
        name: "Prévia",
        description: "",
        items: [{ uid: "previa", pieceId: piece.id, hidden: false, priority: "normal" }],
        updatedAt: "",
      },
    ],
    campaigns: [],
  };
  return buildManifest(d, fakeScreen, { kind: "draft", version: 0, versionId: "previa", mediaUrl });
}
