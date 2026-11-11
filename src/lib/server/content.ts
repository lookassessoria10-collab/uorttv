import "server-only";
/**
 * Serviço de conteúdo: leitura do publicado e do rascunho, gravação do rascunho e publicação.
 */
import fs from "node:fs/promises";
import path from "node:path";
import bundledStore from "../../../data/store.json";
import type { ContentData, DraftDoc, PublishedStore } from "@/types";
import { draftDocSchema, publishedStoreSchema } from "@/lib/schema";
import { checkPublish, mergeForPublish, type PublishScope } from "@/lib/publish";
import { getRepository, type RepoFile } from "./repository";

export const STORE_PATH = "data/store.json";
export const DRAFTS_PATH = "data/drafts.json";

let deployedCache: { raw: unknown; parsed: PublishedStore } | null = null;

/**
 * Versão publicada que ESTA implantação reproduz.
 * Com GitHub (produção): o arquivo empacotado no build. Localmente: o arquivo do disco.
 */
export async function getDeployedStore(): Promise<PublishedStore> {
  let raw: unknown = bundledStore;
  if (getRepository().mode === "local") {
    try {
      raw = JSON.parse(await fs.readFile(path.join(process.cwd(), STORE_PATH), "utf8"));
    } catch {
      raw = bundledStore;
    }
  }
  if (deployedCache && deployedCache.raw === raw) return deployedCache.parsed;
  const parsed = publishedStoreSchema.parse(raw);
  deployedCache = { raw, parsed };
  return parsed;
}

/** Último publicado gravado no repositório (pode ainda não estar implantado). */
export async function getLatestPublished(): Promise<PublishedStore> {
  const text = await getRepository().readText(STORE_PATH);
  if (!text) return getDeployedStore();
  return publishedStoreSchema.parse(JSON.parse(text));
}

export async function getDrafts(): Promise<DraftDoc> {
  const text = await getRepository().readText(DRAFTS_PATH);
  if (!text) {
    const pub = await getLatestPublished();
    return { revision: 0, publishedRevision: 0, updatedAt: pub.publishedAt, updatedBy: "", basedOnVersion: pub.version, data: pub.data };
  }
  return draftDocSchema.parse(JSON.parse(text));
}

export function serialize(v: unknown) {
  return JSON.stringify(v, null, 2) + "\n";
}

export async function saveDrafts(data: ContentData, baseRevision: number, user: string, extraFiles: RepoFile[] = [], message?: string): Promise<DraftDoc> {
  const current = await getDrafts();
  const doc: DraftDoc = draftDocSchema.parse({
    revision: baseRevision + 1,
    updatedAt: new Date().toISOString(),
    updatedBy: user,
    basedOnVersion: current.basedOnVersion,
    publishedRevision: current.publishedRevision,
    data,
  });
  await getRepository().commit(
    [...extraFiles, { path: DRAFTS_PATH, content: serialize(doc) }],
    message ?? `UORT TV: rascunho salvo por ${user} (revisão ${doc.revision})`,
    { path: DRAFTS_PATH, revision: baseRevision },
  );
  return doc;
}

export async function existingMediaFiles(): Promise<Set<string>> {
  return getRepository().listFiles("public/media");
}

export async function preparePublish(scope: PublishScope) {
  const [published, drafts, files] = await Promise.all([getLatestPublished(), getDrafts(), existingMediaFiles()]);
  const check = checkPublish(published.data, drafts.data, scope, files);
  return { published, drafts, check };
}

export async function publish(scope: PublishScope, notes: string, user: string, baseRevision: number) {
  const { published, drafts, check } = await preparePublish(scope);
  if (drafts.revision !== baseRevision) {
    return { ok: false as const, conflict: true, errors: ["O rascunho foi alterado depois que você abriu a página. Recarregue antes de publicar."], warnings: [] };
  }
  if (check.errors.length) return { ok: false as const, conflict: false, errors: check.errors, warnings: check.warnings };

  const merged = mergeForPublish(published.data, drafts.data, scope);
  const version = published.version + 1;
  const stamp = new Date().toISOString();
  const versionId = `v${version}-${stamp.replace(/[-:T]/g, "").slice(0, 12)}`;
  const entry = { version, versionId, publishedAt: stamp, publishedBy: user, notes, scope };
  const store: PublishedStore = publishedStoreSchema.parse({
    version,
    versionId,
    publishedAt: stamp,
    data: merged,
    history: [entry, ...published.history].slice(0, 50),
  });
  const newDrafts: DraftDoc = { ...drafts, revision: drafts.revision + 1, publishedRevision: drafts.revision + 1, basedOnVersion: version, updatedAt: stamp, updatedBy: user };
  const res = await getRepository().commit(
    [
      { path: STORE_PATH, content: serialize(store) },
      { path: DRAFTS_PATH, content: serialize(newDrafts) },
    ],
    `UORT TV: publicação ${versionId} por ${user}${notes ? ` — ${notes.slice(0, 80)}` : ""}`,
    { path: DRAFTS_PATH, revision: baseRevision },
  );
  return { ok: true as const, version, versionId, commitSha: res.commitSha, mode: getRepository().mode, warnings: check.warnings, drafts: newDrafts };
}
