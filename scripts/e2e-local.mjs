#!/usr/bin/env node
/**
 * Teste de ponta a ponta dos fluxos principais, contra um servidor LOCAL (modo arquivos).
 *
 *   npm run build && npm run start          (em outro terminal)
 *   UORT_E2E_PASSWORD=<senha do .env.local> npm run e2e
 *
 * O script faz cópia de data/store.json e data/drafts.json, executa os fluxos
 * (login, rascunho, conflito, upload, segunda TV, publicação seletiva, bloqueio clínico)
 * e restaura os arquivos no final, removendo a mídia de teste.
 * NÃO execute contra a produção (com GitHub configurado ele criaria commits reais).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const B = process.env.UORT_E2E_URL || "http://localhost:3000";
const PW = process.env.UORT_E2E_PASSWORD;
const USER = process.env.UORT_E2E_USER || "admin";
if (!PW) {
  console.error("Defina UORT_E2E_PASSWORD com a senha do painel local.");
  process.exit(1);
}
if (!/localhost|127\.0\.0\.1/.test(B)) {
  console.error("Por segurança, o teste só roda contra localhost.");
  process.exit(1);
}

const files = ["data/store.json", "data/drafts.json"].map((f) => path.join(root, f));
const backup = files.map((f) => fs.readFileSync(f));
const mediaBefore = new Set(fs.readdirSync(path.join(root, "public/media")));

let cookie = "";
let failures = 0;
const H = (extra = {}) => ({ Origin: B, Cookie: cookie, ...extra });
const json = { "Content-Type": "application/json" };
const ok = (c, m) => {
  console.log(`${c ? "OK  " : "FALHA"} ${m}`);
  if (!c) failures++;
};

try {
  let r = await fetch(`${B}/api/auth/login`, { method: "POST", headers: H(json), body: JSON.stringify({ user: USER, password: "senha-errada-123" }) });
  ok(r.status === 401, `login com senha errada é recusado (${r.status})`);
  r = await fetch(`${B}/api/admin/drafts`);
  ok(r.status === 401, `API administrativa exige sessão (${r.status})`);
  r = await fetch(`${B}/api/auth/login`, { method: "POST", headers: H(json), body: JSON.stringify({ user: USER, password: PW }) });
  const sc = r.headers.get("set-cookie") || "";
  cookie = sc.split(";")[0];
  ok(r.ok && /HttpOnly/i.test(sc) && /SameSite=lax/i.test(sc), "login correto cria sessão HttpOnly/SameSite");

  r = await fetch(`${B}/api/admin/drafts`, { method: "PUT", headers: { Cookie: cookie, Origin: "http://site-externo.example", ...json }, body: "{}" });
  ok(r.status === 403, `gravação vinda de outra origem é bloqueada (${r.status})`);

  const tv0 = await (await fetch(`${B}/api/tv/recepcao-horizontal`)).json();
  let { drafts } = await (await fetch(`${B}/api/admin/drafts`, { headers: H() })).json();
  const rev0 = drafts.revision;
  const data = drafts.data;

  // 1) Rascunho: aprova a peça de coluna, muda duração e ordem
  const col = data.pieces.find((p) => p.id === "especialidade-coluna");
  Object.assign(col.approval, { status: "aprovado", reviewedBy: "Revisor de teste", approvedAt: "2026-11-10" });
  col.durationSec = 10;
  const pl = data.playlists.find((p) => p.id === "pl-institucional");
  pl.items.splice(1, 0, pl.items.splice(2, 1)[0]);
  r = await fetch(`${B}/api/admin/drafts`, { method: "PUT", headers: H(json), body: JSON.stringify({ data, baseRevision: rev0 }) });
  let j = await r.json();
  ok(r.ok && j.drafts.revision === rev0 + 1, `rascunho salvo (revisão ${j.drafts?.revision})`);
  const tv1 = await (await fetch(`${B}/api/tv/recepcao-horizontal`)).json();
  ok(tv1.versionId === tv0.versionId && tv1.defaultPlaylist.items[1].pieceId === tv0.defaultPlaylist.items[1].pieceId, "salvar rascunho NÃO altera a TV pública");

  // 2) Conflito de edição
  r = await fetch(`${B}/api/admin/drafts`, { method: "PUT", headers: H(json), body: JSON.stringify({ data, baseRevision: rev0 }) });
  ok(r.status === 409, `revisão desatualizada gera conflito (${r.status})`);

  // 3) Upload de imagem válida e de arquivo falso
  drafts = j.drafts;
  const img = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#178C9C" } }).webp({ quality: 80 }).toBuffer();
  const form = new FormData();
  form.set("baseRevision", String(drafts.revision));
  form.set("data", JSON.stringify(drafts.data));
  form.append("files", new Blob([img], { type: "image/webp" }), "teste-e2e.webp");
  form.append("meta", JSON.stringify({ name: "Teste E2E", category: "institucional", authorization: "nao-requer", illustrative: true }));
  r = await fetch(`${B}/api/admin/media`, { method: "POST", headers: H(), body: form });
  j = await r.json();
  ok(r.ok && j.created?.[0]?.width === 1600, `upload de imagem registrado (${j.created?.[0]?.file ?? j.error})`);
  const media = j.created[0];
  r = await fetch(`${B}/api/admin/media-file/${media.file.replace("media/", "")}`, { headers: H() });
  ok(r.ok && r.headers.get("content-type") === "image/webp", "imagem enviada disponível para o painel");
  const fake = new FormData();
  fake.set("baseRevision", String(j.drafts.revision));
  fake.set("data", JSON.stringify(j.drafts.data));
  fake.append("files", new Blob([Buffer.from("<html>nada</html>")], { type: "image/png" }), "falso.png");
  fake.append("meta", JSON.stringify({ name: "Falso", category: "institucional", authorization: "pendente" }));
  r = await fetch(`${B}/api/admin/media`, { method: "POST", headers: H(), body: fake });
  ok(r.status === 415, `arquivo que não é imagem é rejeitado (${r.status})`);

  // 4) Peça nova com a imagem + programação própria para a segunda TV
  drafts = j.drafts;
  const d = drafts.data;
  const now = new Date().toISOString();
  const base = structuredClone(d.pieces.find((p) => p.id === "fisioterapia"));
  d.pieces.push({
    ...base,
    id: "teste-e2e",
    name: "Peça de teste E2E",
    template: "mensagem",
    variant: "foto",
    content: { ...base.content, title: "Peça criada no teste E2E", highlight: "" },
    media: { ...base.media, primary: { mediaId: media.id, focal: { x: 50, y: 50 }, zoom: 1 } },
    approval: { ...base.approval, requiresApproval: false, status: "aprovado" },
    createdAt: now,
    updatedAt: now,
  });
  d.playlists.push({
    id: "pl-espera",
    name: "Sala de espera",
    description: "",
    updatedAt: now,
    items: [
      { uid: "e1", pieceId: "teste-e2e", hidden: false, priority: "normal", durationSec: 5 },
      { uid: "e2", pieceId: "agendamento", hidden: false, priority: "normal" },
    ],
  });
  d.screens.find((s) => s.id === "tv-espera").playlistId = "pl-espera";
  r = await fetch(`${B}/api/admin/drafts`, { method: "PUT", headers: H(json), body: JSON.stringify({ data: d, baseRevision: drafts.revision }) });
  j = await r.json();
  ok(r.ok, "segunda TV com programação própria salva no rascunho");
  drafts = j.drafts;

  // 5) Publicação somente da sala de espera
  const scope = { screenIds: ["tv-espera"], campaigns: false, settings: false };
  j = await (await fetch(`${B}/api/admin/publish/check`, { method: "POST", headers: H(json), body: JSON.stringify({ scope }) })).json();
  ok(j.errors.length === 0, `verificação de publicação sem erros ${JSON.stringify(j.errors)}`);
  r = await fetch(`${B}/api/admin/publish`, { method: "POST", headers: H(json), body: JSON.stringify({ scope, notes: "teste E2E", baseRevision: drafts.revision }) });
  j = await r.json();
  ok(r.ok && j.version === tv0.version + 1, `publicado v${j.version} (modo ${j.mode})`);
  const ver = await (await fetch(`${B}/api/version`)).json();
  ok(ver.version === j.version, `site serve a nova versão (/api/version = v${ver.version})`);
  const esp = await (await fetch(`${B}/api/tv/espera-horizontal`)).json();
  ok(esp.defaultPlaylist.items[0].pieceId === "teste-e2e" && esp.pieces["teste-e2e"].primary.src === `/${media.file}`, "TV da sala de espera recebeu a nova programação");
  const rec = await (await fetch(`${B}/api/tv/recepcao-horizontal`)).json();
  ok(rec.defaultPlaylist.items[1].pieceId === tv0.defaultPlaylist.items[1].pieceId, "TV da recepção manteve a programação anterior (fora do escopo)");
  r = await fetch(`${B}/${media.file}`);
  ok(r.ok, `mídia publicada servida em /${media.file}`);

  // 6) Conteúdo clínico alterado sem aprovação é bloqueado
  const d2 = j.drafts.data;
  d2.pieces.find((p) => p.id === "especialidade-ombro").content.title = "Alterado sem aprovação";
  r = await fetch(`${B}/api/admin/drafts`, { method: "PUT", headers: H(json), body: JSON.stringify({ data: d2, baseRevision: j.drafts.revision }) });
  const j2 = await r.json();
  r = await fetch(`${B}/api/admin/publish`, {
    method: "POST",
    headers: H(json),
    body: JSON.stringify({ scope: { screenIds: ["tv-recepcao"], campaigns: false, settings: false }, notes: "", baseRevision: j2.drafts.revision }),
  });
  const j3 = await r.json();
  ok(r.status === 422 && j3.errors.some((e) => e.includes("aprovado")), "conteúdo clínico alterado sem aprovação é bloqueado");
} catch (e) {
  failures++;
  console.error("Erro:", e);
} finally {
  files.forEach((f, i) => fs.writeFileSync(f, backup[i]));
  for (const f of fs.readdirSync(path.join(root, "public/media"))) if (!mediaBefore.has(f)) fs.rmSync(path.join(root, "public/media", f));
  console.log("Dados restaurados.");
}
console.log(failures ? `${failures} falha(s).` : "Todos os fluxos passaram.");
process.exit(failures ? 1 : 0);
