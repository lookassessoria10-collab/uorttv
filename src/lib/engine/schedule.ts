/**
 * Motor de programação.
 *
 * Funções puras: recebem o manifesto publicado e o instante atual e devolvem a sequência de peças
 * do próximo ciclo. Como as campanhas futuras já fazem parte do manifesto (com datas), o player
 * passa a exibi-las automaticamente quando a data chega, sem nova publicação nem novo deploy.
 */
import type { Campaign, ManifestCampaign, ManifestItem, ManifestPlaylist, PlayerManifest } from "@/types";
import { inWindow, zonedParts } from "@/lib/time";

export type CampaignWindow = Pick<
  Campaign,
  "enabled" | "startDate" | "endDate" | "weekdays" | "dailyStart" | "dailyEnd"
>;

export type CampaignStatus = "desativada" | "programada" | "em-exibicao" | "fora-do-horario" | "encerrada";

export function campaignStatus(c: CampaignWindow, now: Date, tz: string): CampaignStatus {
  if (!c.enabled) return "desativada";
  const z = zonedParts(now, tz);
  if (z.date < c.startDate) return "programada";
  if (z.date > c.endDate) return "encerrada";
  const dayOk = !c.weekdays?.length || c.weekdays.includes(z.weekday);
  if (!dayOk || !inWindow(z.minutes, c.dailyStart, c.dailyEnd)) return "fora-do-horario";
  return "em-exibicao";
}

export function isCampaignActive(c: CampaignWindow, now: Date, tz: string): boolean {
  return campaignStatus(c, now, tz) === "em-exibicao";
}

/** Playlist vigente: a primeira regra de horário que coincidir, senão a playlist padrão. */
export function resolvePlaylist(manifest: PlayerManifest, now: Date): ManifestPlaylist {
  const z = zonedParts(now, manifest.timezone);
  for (const rule of manifest.scheduleRules) {
    if (rule.weekdays.includes(z.weekday) && inWindow(z.minutes, rule.start, rule.end)) {
      const pl = manifest.playlists[rule.playlistId];
      if (pl && pl.items.length) return pl;
    }
  }
  return manifest.defaultPlaylist;
}

export interface SequenceEntry extends ManifestItem {
  /** Chave única dentro do ciclo. */
  key: string;
  campaignId?: string;
}

function withHighPriority(items: ManifestItem[]): ManifestItem[] {
  const high = items.filter((i) => i.priority === "alta");
  if (!high.length || items.length < 6) return items;
  const mid = Math.floor(items.length / 2);
  const out = [...items];
  out.splice(mid, 0, ...high.map((i) => ({ ...i, uid: `${i.uid}~rep` })));
  return out;
}

export function buildSequence(manifest: PlayerManifest, now: Date): SequenceEntry[] {
  const valid = (i: ManifestItem) => Boolean(manifest.pieces[i.pieceId]);
  const playlist = resolvePlaylist(manifest, now);
  const base = withHighPriority(playlist.items.filter(valid));

  const active = manifest.campaigns
    .filter((c) => isCampaignActive(c, now, manifest.timezone))
    .map((c) => ({ ...c, items: c.items.filter(valid) }))
    .filter((c) => c.items.length > 0)
    .sort((a, b) => b.priority - a.priority);

  const tag = (c: ManifestCampaign) => (i: ManifestItem): SequenceEntry => ({ ...i, key: "", campaignId: c.id });

  const exclusive = active.filter((c) => c.mode === "exclusiva");
  let entries: SequenceEntry[];
  if (exclusive.length) {
    entries = exclusive.flatMap((c) => c.items.map(tag(c)));
  } else {
    const blocks = active.filter((c) => c.mode === "bloco").flatMap((c) => c.items.map(tag(c)));
    const interleaved = active.filter((c) => c.mode === "intercalar");
    const body: SequenceEntry[] = [];
    // Fila circular das peças intercaladas (alterna entre campanhas pela prioridade).
    const queue: SequenceEntry[] = [];
    const maxLen = Math.max(0, ...interleaved.map((c) => c.items.length));
    for (let k = 0; k < maxLen; k++) {
      for (const c of interleaved) if (c.items[k]) queue.push(tag(c)(c.items[k]));
    }
    let q = 0;
    base.forEach((item, idx) => {
      body.push({ ...item, key: "" });
      if (!queue.length) return;
      const interval = interleaved.find((c) => c.id === queue[q % queue.length].campaignId)?.interval ?? 4;
      if ((idx + 1) % interval === 0) {
        body.push(queue[q % queue.length]);
        q++;
      }
    });
    if (queue.length && q === 0 && base.length) body.push(queue[0]);
    if (!base.length) body.push(...queue);
    entries = [...blocks, ...body];
  }
  return entries.map((e, n) => ({ ...e, key: `${n}:${e.uid}` }));
}

export function sequenceDuration(entries: { durationSec: number }[]): number {
  return entries.reduce((s, e) => s + e.durationSec, 0);
}

export function formatDuration(totalSec: number): string {
  const s = Math.round(totalSec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m ? `${m} min ${String(r).padStart(2, "0")} s` : `${r} s`;
}
