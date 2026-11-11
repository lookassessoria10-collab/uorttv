import type { z } from "zod";
import type * as S from "@/lib/schema";

export type Orientation = z.infer<typeof S.orientationSchema>;
export type Transition = z.infer<typeof S.transitionSchema>;
export type Media = z.infer<typeof S.mediaSchema>;
export type MediaCategory = z.infer<typeof S.mediaCategorySchema>;
export type MediaAuthorization = z.infer<typeof S.mediaAuthorizationSchema>;
export type TemplateId = z.infer<typeof S.templateIdSchema>;
export type PieceCategory = z.infer<typeof S.pieceCategorySchema>;
export type MediaSlot = z.infer<typeof S.mediaSlotSchema>;
export type Focal = z.infer<typeof S.focalSchema>;
export type QrConfig = z.infer<typeof S.qrConfigSchema>;
export type Piece = z.infer<typeof S.pieceSchema>;
export type PieceContent = Piece["content"];
export type Approval = z.infer<typeof S.approvalSchema>;
export type ApprovalStatus = z.infer<typeof S.approvalStatusSchema>;
export type PlaylistItem = z.infer<typeof S.playlistItemSchema>;
export type Playlist = z.infer<typeof S.playlistSchema>;
export type ScheduleRule = z.infer<typeof S.scheduleRuleSchema>;
export type Screen = z.infer<typeof S.screenSchema>;
export type Playback = z.infer<typeof S.playbackSchema>;
export type Unit = z.infer<typeof S.unitSchema>;
export type Campaign = z.infer<typeof S.campaignSchema>;
export type Settings = z.infer<typeof S.settingsSchema>;
export type HoursRow = z.infer<typeof S.hoursRowSchema>;
export type HoursException = z.infer<typeof S.hoursExceptionSchema>;
export type Insurer = z.infer<typeof S.insurerSchema>;
export type ContentData = z.infer<typeof S.contentDataSchema>;
export type PublishedStore = z.infer<typeof S.publishedStoreSchema>;
export type Publication = z.infer<typeof S.publicationSchema>;
export type DraftDoc = z.infer<typeof S.draftDocSchema>;

/* ------------------------------------------------------------------ */
/* Manifesto entregue ao player                                        */
/* ------------------------------------------------------------------ */

/** Mídia já resolvida para a orientação da tela. */
export interface ResolvedImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  focal: Focal;
  zoom: number;
  kind: "image" | "video";
  poster?: string;
  durationSec?: number;
}

/** Contexto institucional que os templates usam (telefones, horários, convênios...). */
export interface InstitutionalContext {
  clinicName: string;
  shortName: string;
  tagline: string;
  institutionalMessage: string;
  phone: string;
  whatsapp: string;
  whatsappUrl: string;
  siteUrl: string;
  schedulingUrl: string;
  address: { lines: string[]; confirmed: boolean };
  urgentCare: Settings["urgentCare"];
  appointments: Settings["appointments"];
  insurers: { id: string; name: string; logo?: string }[];
  insurerNote: string;
  medicalLine: string;
  logoColor?: string;
  logoWhite?: string;
  colors: Settings["brand"]["colors"];
  fonts: Settings["brand"]["fonts"];
  contingency: Settings["contingency"];
  timezone: string;
}

/** Peça pronta para reprodução numa orientação específica. */
export interface RenderPiece {
  id: string;
  name: string;
  template: TemplateId;
  variant: string;
  theme: Piece["theme"];
  accentColor?: string;
  backgroundColor?: string;
  content: PieceContent;
  primary?: ResolvedImage;
  secondary?: ResolvedImage;
  gallery: ResolvedImage[];
  art?: { image: ResolvedImage; native: boolean };
  video?: ResolvedImage;
  qrUrl?: string;
  durationSec: number;
  transition: Transition;
  /** Lista de URLs que precisam estar carregadas antes da exibição. */
  assets: string[];
}

export interface ManifestItem {
  uid: string;
  pieceId: string;
  durationSec: number;
  transition: Transition;
  priority: "normal" | "alta";
}

export interface ManifestCampaign {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dailyStart?: string;
  dailyEnd?: string;
  weekdays: number[];
  enabled: boolean;
  priority: number;
  mode: Campaign["mode"];
  interval: number;
  items: ManifestItem[];
}

export interface ManifestPlaylist {
  id: string;
  name: string;
  items: ManifestItem[];
}

export interface PlayerManifest {
  kind: "published" | "draft";
  version: number;
  versionId: string;
  generatedAt: string;
  screen: {
    id: string;
    slug: string;
    name: string;
    orientation: Orientation;
    resolution: { width: number; height: number };
    status: Screen["status"];
    refreshIntervalSec: number;
    playback: Playback;
    unitName: string;
  };
  timezone: string;
  context: InstitutionalContext;
  /** Peças renderizáveis indexadas por id. */
  pieces: Record<string, RenderPiece>;
  defaultPlaylist: ManifestPlaylist;
  /** Playlists alternativas usadas por regras de horário. */
  playlists: Record<string, ManifestPlaylist>;
  scheduleRules: Screen["scheduleRules"];
  campaigns: ManifestCampaign[];
  /** Todas as mídias que o player pode precisar (para cache offline). */
  assets: string[];
  warnings: string[];
}

export type PublishState =
  | "rascunho"
  | "salvo"
  | "publicando"
  | "aguardando-implantacao"
  | "publicado"
  | "erro";
