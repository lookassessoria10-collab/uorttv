import { describe, expect, it } from "vitest";
import store from "../data/store.json";
import drafts from "../data/drafts.json";
import { publishedStoreSchema, draftDocSchema } from "@/lib/schema";
import { checkPublish, draftDiffSummary, mergeForPublish } from "@/lib/publish";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSession, verifySession } from "@/lib/auth/session";
import type { ContentData } from "@/types";

const published = publishedStoreSchema.parse(store).data;
const draft = draftDocSchema.parse(drafts).data;
const all = { screenIds: draft.screens.map((s) => s.id), campaigns: true, settings: true };

describe("publicação", () => {
  it("rascunho sem alterações clínicas novas pode ser publicado", () => {
    const d: ContentData = structuredClone(published);
    const r = checkPublish(published, d, all);
    expect(r.errors).toEqual([]);
  });

  it("bloqueia conteúdo clínico alterado e não aprovado", () => {
    const d: ContentData = structuredClone(published);
    d.pieces.find((p) => p.id === "especialidade-coluna")!.content.title = "Novo título";
    const r = checkPublish(published, d, all);
    expect(r.errors.join(" ")).toMatch(/precisa ser aprovado/);
    d.pieces.find((p) => p.id === "especialidade-coluna")!.approval.status = "aprovado";
    expect(checkPublish(published, d, all).errors).toEqual([]);
  });

  it("campanha em rascunho com peça clínica não aprovada bloqueia a publicação das campanhas", () => {
    const r = checkPublish(published, draft, all);
    expect(r.errors.some((e) => e.includes("Prevenção de quedas"))).toBe(true);
    // Sem as campanhas no escopo, as telas podem ser publicadas
    expect(checkPublish(published, draft, { ...all, campaigns: false }).errors).toEqual([]);
  });

  it("publica somente as telas selecionadas", () => {
    const d: ContentData = structuredClone(published);
    d.playlists.push({ id: "pl-nova", name: "Nova", description: "", items: [{ uid: "a", pieceId: "agendamento", hidden: false, priority: "normal" }], updatedAt: "" });
    d.screens.find((s) => s.id === "tv-espera")!.playlistId = "pl-nova";
    d.screens.find((s) => s.id === "tv-recepcao")!.name = "Recepção (renomeada)";
    const merged = mergeForPublish(published, d, { screenIds: ["tv-espera"], campaigns: false, settings: false });
    expect(merged.screens.find((s) => s.id === "tv-espera")!.playlistId).toBe("pl-nova");
    // A recepção mantém a versão publicada
    expect(merged.screens.find((s) => s.id === "tv-recepcao")!.name).toBe("Recepção · TV horizontal");
    expect(merged.playlists.some((p) => p.id === "pl-institucional")).toBe(true);
  });

  it("detecta mídia inexistente no repositório", () => {
    const r = checkPublish(published, published, all, new Set(["public/media/nada.webp"]));
    expect(r.errors.some((e) => e.includes("não encontrado no repositório"))).toBe(true);
  });

  it("detecta endereço de TV duplicado", () => {
    const d: ContentData = structuredClone(published);
    d.screens[1].slug = d.screens[0].slug;
    expect(checkPublish(published, d, all).errors.join(" ")).toMatch(/usado por duas telas/);
  });

  it("resumo de diferenças aponta telas alteradas", () => {
    const d: ContentData = structuredClone(published);
    d.playlists.find((p) => p.id === "pl-corredor")!.items.reverse();
    expect(draftDiffSummary(published, d).changedScreenIds).toEqual(["tv-corredor"]);
  });
});

describe("autenticação", () => {
  it("hash scrypt confere a senha correta e rejeita a errada", async () => {
    const h = await hashPassword("senha-de-teste-123");
    expect(h.startsWith("scrypt:")).toBe(true);
    expect(await verifyPassword("senha-de-teste-123", h)).toBe(true);
    expect(await verifyPassword("outra-senha", h)).toBe(false);
  });

  it("sessão assinada expira e não aceita adulteração", async () => {
    const secret = "x".repeat(40);
    const token = await signSession({ u: "admin", exp: Math.floor(Date.now() / 1000) + 60 }, secret);
    expect((await verifySession(token, secret))?.u).toBe("admin");
    expect(await verifySession(token, "y".repeat(40))).toBeNull();
    const [body, sig] = token.split(".");
    expect(await verifySession(`${body}x.${sig}`, secret)).toBeNull();
    const expired = await signSession({ u: "admin", exp: Math.floor(Date.now() / 1000) - 1 }, secret);
    expect(await verifySession(expired, secret)).toBeNull();
  });
});
