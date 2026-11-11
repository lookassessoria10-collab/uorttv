/** Criação de entidades novas com valores padrão válidos. */
import type { Campaign, ContentData, Piece, Playlist, Screen, TemplateId, Unit } from "@/types";
import { TEMPLATE_BY_ID } from "@/lib/templates-meta";
import { uniqueId, uid } from "@/lib/utils";

export function newPiece(template: TemplateId, data: ContentData, user = ""): Piece {
  const meta = TEMPLATE_BY_ID[template];
  const now = new Date().toISOString();
  return {
    id: uniqueId(`peca-${meta.id}`, data.pieces.map((p) => p.id)),
    name: `Nova peça · ${meta.label}`,
    category: meta.category,
    template,
    variant: meta.variants[0].id,
    theme: meta.defaults.theme,
    content: {
      eyebrow: "",
      title: "",
      highlight: "",
      subtitle: "",
      body: "",
      items: [],
      footer: "",
      disclaimer: "",
      useInstitutionalContact: true,
      showContact: false,
      showHours: false,
      showLogo: false,
      showMedicalInfo: false,
      qr: { enabled: false, target: "whatsapp", label: "" },
      dateLabel: "",
      ...meta.defaults.content,
    },
    media: { primary: { focal: { x: 50, y: 50 }, zoom: 1 }, secondary: { focal: { x: 50, y: 50 }, zoom: 1 }, gallery: [], useVideoDuration: false },
    durationSec: meta.defaults.durationSec || data.settings.playback.defaultDurationSec,
    transition: meta.defaults.transition || data.settings.playback.defaultTransition,
    orientations: ["horizontal", "vertical"],
    approval: {
      status: "rascunho",
      requiresApproval: meta.requiresApproval,
      createdBy: user,
      reviewedBy: "",
      approvedAt: "",
      imageAuthorization: "pendente",
      mediaOrigin: "",
      notes: "",
    },
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function newPlaylist(data: ContentData, name = "Nova playlist"): Playlist {
  return { id: uniqueId(`pl-${name}`, data.playlists.map((p) => p.id)), name, description: "", items: [], updatedAt: new Date().toISOString() };
}

export function playlistItem(pieceId: string) {
  return { uid: uid("item"), pieceId, hidden: false, priority: "normal" as const };
}

export function newScreen(data: ContentData): Screen {
  const unitId = data.units[0]?.id ?? data.settings.mainUnitId;
  return {
    id: uniqueId("tv-nova", data.screens.map((s) => s.id)),
    slug: uniqueId("nova-tv", data.screens.map((s) => s.slug)),
    name: "Nova TV",
    unitId,
    location: "",
    orientation: "horizontal",
    resolution: { width: 1920, height: 1080 },
    playlistId: data.playlists[0]?.id ?? "",
    scheduleRules: [],
    status: "ativa",
    refreshIntervalSec: data.settings.playback.refreshIntervalSec,
    playback: { showQr: true, showProgress: false, safeAreaPct: 4, dailyReloadHour: 4, fit: "contain", rotation: 0 },
    notes: "",
  };
}

export function newUnit(data: ContentData): Unit {
  return {
    id: uniqueId("unidade", data.units.map((u) => u.id)),
    name: "Nova unidade",
    slug: uniqueId("unidade", data.units.map((u) => u.slug)),
    building: "",
    street: "",
    complement: "",
    district: "",
    city: "Salvador",
    state: "BA",
    zip: "",
    timezone: data.settings.playback.timezone,
    active: true,
    addressConfirmed: false,
  };
}

export function newCampaign(data: ContentData): Campaign {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: uniqueId("campanha", data.campaigns.map((c) => c.id)),
    name: "Nova campanha",
    description: "",
    category: "institucional",
    startDate: today,
    endDate: today,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
    priority: 5,
    pieceIds: [],
    unitIds: data.units.map((u) => u.id),
    screenIds: [],
    orientations: ["horizontal", "vertical"],
    mode: "intercalar",
    interval: 4,
    updatedAt: new Date().toISOString(),
  };
}
