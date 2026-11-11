import { z } from "zod";
import { adminRoute, json } from "@/lib/server/guard";
import { preparePublish } from "@/lib/server/content";
import { draftDiffSummary } from "@/lib/publish";

export const dynamic = "force-dynamic";

const schema = z.object({
  scope: z.object({ screenIds: z.array(z.string().max(80)).max(200), campaigns: z.boolean(), settings: z.boolean() }),
});

export const POST = adminRoute(async (req) => {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Escopo inválido." }, 400);
  const { published, drafts, check } = await preparePublish(parsed.data.scope);
  return json({ ...check, diff: draftDiffSummary(published.data, drafts.data), draftsRevision: drafts.revision });
});
