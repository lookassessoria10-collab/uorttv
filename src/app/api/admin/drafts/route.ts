import { z } from "zod";
import { adminRoute, json } from "@/lib/server/guard";
import { getDeployedStore, getDrafts, getLatestPublished, saveDrafts } from "@/lib/server/content";
import { getRepository } from "@/lib/server/repository";
import { configProblems } from "@/lib/server/env";
import { contentDataSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

export const GET = adminRoute(async (_req, user) => {
  const [drafts, published, deployed] = await Promise.all([getDrafts(), getLatestPublished(), getDeployedStore()]);
  const repo = getRepository();
  return json({
    user,
    drafts,
    published,
    deployed: { version: deployed.version, versionId: deployed.versionId, publishedAt: deployed.publishedAt },
    storage: { mode: repo.mode, writable: repo.writable },
    problems: configProblems(),
  });
});

const putSchema = z.object({ data: contentDataSchema, baseRevision: z.number().int().nonnegative(), message: z.string().max(200).optional() });

export const PUT = adminRoute(async (req, user) => {
  const parsed = putSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return json({ error: `Dados inválidos em ${issue?.path.join(".")}: ${issue?.message}` }, 400);
  }
  const doc = await saveDrafts(parsed.data.data, parsed.data.baseRevision, user, [], parsed.data.message);
  return json({ drafts: doc });
});
