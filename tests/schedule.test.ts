import { describe, expect, it } from "vitest";
import store from "../data/store.json";
import drafts from "../data/drafts.json";
import { publishedStoreSchema, draftDocSchema } from "@/lib/schema";
import { buildManifest, findScreen } from "@/lib/manifest";
import { buildSequence, campaignStatus, isCampaignActive, sequenceDuration } from "@/lib/engine/schedule";
import { inWindow, zonedParts } from "@/lib/time";
import type { ContentData } from "@/types";

const published = publishedStoreSchema.parse(store);
const draft = draftDocSchema.parse(drafts);

/** Data/hora no fuso da Bahia (UTC-3). */
const bahia = (iso: string) => new Date(`${iso}-03:00`);

describe("fuso horário", () => {
  it("converte para America/Bahia", () => {
    const z = zonedParts(new Date("2026-12-01T02:30:00Z"), "America/Bahia");
    expect(z.date).toBe("2026-11-30");
    expect(z.minutes).toBe(23 * 60 + 30);
    expect(z.weekday).toBe(1); // segunda-feira
  });
  it("janela que atravessa a meia-noite", () => {
    expect(inWindow(23 * 60, "22:00", "02:00")).toBe(true);
    expect(inWindow(60, "22:00", "02:00")).toBe(true);
    expect(inWindow(12 * 60, "22:00", "02:00")).toBe(false);
  });
});

describe("campanhas", () => {
  const camp = { enabled: true, startDate: "2026-12-01", endDate: "2026-12-20", weekdays: [1, 2, 3, 4, 5, 6], dailyStart: "07:00", dailyEnd: "19:00" };
  it("programada antes do início", () => {
    expect(campaignStatus(camp, bahia("2026-11-30T10:00:00"), "America/Bahia")).toBe("programada");
  });
  it("entra em exibição sozinha na data publicada", () => {
    expect(isCampaignActive(camp, bahia("2026-12-01T07:00:00"), "America/Bahia")).toBe(true);
  });
  it("respeita horário diário e dias da semana", () => {
    expect(campaignStatus(camp, bahia("2026-12-01T20:00:00"), "America/Bahia")).toBe("fora-do-horario");
    expect(campaignStatus(camp, bahia("2026-12-06T10:00:00"), "America/Bahia")).toBe("fora-do-horario"); // domingo
  });
  it("encerra depois da data final", () => {
    expect(campaignStatus(camp, bahia("2026-12-21T08:00:00"), "America/Bahia")).toBe("encerrada");
  });
  it("desativada nunca exibe", () => {
    expect(campaignStatus({ ...camp, enabled: false }, bahia("2026-12-02T10:00:00"), "America/Bahia")).toBe("desativada");
  });
});

describe("manifesto e sequência", () => {
  it("dados iniciais são válidos", () => {
    expect(published.data.pieces.length).toBeGreaterThanOrEqual(15);
    expect(draft.data.screens.length).toBeGreaterThanOrEqual(2);
  });

  it("TV horizontal recebe a programação completa de 15 peças", () => {
    const screen = findScreen(published.data, "recepcao-horizontal")!;
    const m = buildManifest(published.data, screen, { kind: "published", version: 1, versionId: "t" });
    expect(m.screen.orientation).toBe("horizontal");
    expect(m.defaultPlaylist.items).toHaveLength(15);
    expect(m.warnings).toEqual([]);
    // fora do período de campanhas
    const seq = buildSequence(m, bahia("2026-10-10T10:00:00"));
    expect(seq.map((e) => e.pieceId)).toEqual(m.defaultPlaylist.items.map((i) => i.pieceId));
    expect(sequenceDuration(seq)).toBe(m.defaultPlaylist.items.reduce((s, i) => s + i.durationSec, 0));
  });

  it("TV vertical usa a própria orientação e playlist", () => {
    const screen = findScreen(published.data, "corredor-vertical")!;
    const m = buildManifest(published.data, screen, { kind: "published", version: 1, versionId: "t" });
    expect(m.screen.orientation).toBe("vertical");
    expect(m.defaultPlaylist.id).toBe("pl-corredor");
    expect(m.screen.playback.showQr).toBe(false);
    expect(Object.values(m.pieces).every((p) => !p.qrUrl)).toBe(true);
  });

  it("campanha intercalada entra durante o período e sai depois", () => {
    const screen = findScreen(published.data, "recepcao-horizontal")!;
    const m = buildManifest(published.data, screen, { kind: "published", version: 1, versionId: "t" });
    const during = buildSequence(m, bahia("2026-11-15T10:00:00"));
    const after = buildSequence(m, bahia("2026-12-02T10:00:00"));
    expect(during.filter((e) => e.campaignId === "novembro-azul-2026").length).toBeGreaterThan(0);
    expect(after.some((e) => e.campaignId)).toBe(false);
  });

  it("campanha futura do rascunho (bloco) aparece só a partir da data", () => {
    const screen = findScreen(draft.data, "recepcao-horizontal")!;
    const m = buildManifest(draft.data, screen, { kind: "draft", version: 1, versionId: "t" });
    // A peça da campanha de dezembro está em rascunho, mas o motor a inclui se estiver no manifesto
    const before = buildSequence(m, bahia("2026-11-30T10:00:00"));
    const during = buildSequence(m, bahia("2026-12-02T10:00:00"));
    expect(before.some((e) => e.campaignId === "prevencao-quedas-2026")).toBe(false);
    expect(during[0].campaignId).toBe("prevencao-quedas-2026");
  });

  it("campanha exclusiva substitui a programação", () => {
    const data: ContentData = structuredClone(published.data);
    data.campaigns[0].mode = "exclusiva";
    const screen = findScreen(data, "recepcao-horizontal")!;
    const m = buildManifest(data, screen, { kind: "published", version: 1, versionId: "t" });
    const seq = buildSequence(m, bahia("2026-11-15T10:00:00"));
    expect(seq.every((e) => e.campaignId === data.campaigns[0].id)).toBe(true);
  });

  it("regra de horário troca a playlist da tela", () => {
    const data: ContentData = structuredClone(published.data);
    const screen = data.screens.find((s) => s.id === "tv-recepcao")!;
    screen.scheduleRules = [{ id: "manha", label: "", weekdays: [1, 2, 3, 4, 5], start: "07:00", end: "12:00", playlistId: "pl-corredor" }];
    const m = buildManifest(data, screen, { kind: "published", version: 1, versionId: "t" });
    expect(buildSequence(m, bahia("2026-10-14T09:00:00")).length).toBe(m.playlists["pl-corredor"].items.length);
    expect(buildSequence(m, bahia("2026-10-14T15:00:00")).length).toBe(15);
  });

  it("peças ocultas, arquivadas ou sem a orientação ficam fora", () => {
    const data: ContentData = structuredClone(published.data);
    const pl = data.playlists.find((p) => p.id === "pl-institucional")!;
    pl.items[1].hidden = true;
    data.pieces.find((p) => p.id === pl.items[2].pieceId)!.archived = true;
    data.pieces.find((p) => p.id === pl.items[3].pieceId)!.orientations = ["vertical"];
    const m = buildManifest(data, findScreen(data, "recepcao-horizontal")!, { kind: "published", version: 1, versionId: "t" });
    expect(m.defaultPlaylist.items).toHaveLength(12);
  });

  it("prioridade alta repete a peça no meio do ciclo", () => {
    const data: ContentData = structuredClone(published.data);
    data.playlists.find((p) => p.id === "pl-institucional")!.items[1].priority = "alta";
    const m = buildManifest(data, findScreen(data, "recepcao-horizontal")!, { kind: "published", version: 1, versionId: "t" });
    const seq = buildSequence(m, bahia("2026-10-10T10:00:00"));
    expect(seq.filter((e) => e.pieceId === "pronto-atendimento-chamada")).toHaveLength(2);
  });

  it("arte pronta só vertical vira composição de adaptação na TV horizontal", () => {
    const data: ContentData = structuredClone(published.data);
    data.pieces.push({
      ...structuredClone(data.pieces[0]),
      id: "arte-teste",
      template: "arte-pronta",
      media: { primary: { focal: { x: 50, y: 50 }, zoom: 1 }, secondary: { focal: { x: 50, y: 50 }, zoom: 1 }, gallery: [], artVerticalId: "recepcao-uort", useVideoDuration: false },
    });
    data.playlists[0].items.push({ uid: "x", pieceId: "arte-teste", hidden: false, priority: "normal" });
    const m = buildManifest(data, findScreen(data, "recepcao-horizontal")!, { kind: "published", version: 1, versionId: "t" });
    expect(m.pieces["arte-teste"].art?.native).toBe(false);
    const v = buildManifest(data, { ...findScreen(data, "recepcao-horizontal")!, orientation: "vertical" }, { kind: "published", version: 1, versionId: "t" });
    expect(v.pieces["arte-teste"].art?.native).toBe(true);
  });

  it("personagem sem arquivo oficial não é exibida", () => {
    const m = buildManifest(draft.data, { ...findScreen(draft.data, "recepcao-horizontal")!, playlistId: "p" }, { kind: "draft", version: 1, versionId: "t" });
    expect(m.pieces["personagem-maia"]).toBeUndefined();
  });

  it("enquadramento por orientação: foto exclusiva no 9:16", () => {
    const pa = published.data.pieces.find((p) => p.id === "pronto-atendimento-chamada")!;
    const data = published.data;
    const h = buildManifest(data, findScreen(data, "recepcao-horizontal")!, { kind: "published", version: 1, versionId: "t" });
    const v = buildManifest(data, findScreen(data, "corredor-vertical")!, { kind: "published", version: 1, versionId: "t" });
    expect(h.pieces[pa.id].primary?.src).toContain("pa-sala-atendimento");
    expect(v.pieces[pa.id].primary?.src).toContain("pa-box-observacao");
  });
});
