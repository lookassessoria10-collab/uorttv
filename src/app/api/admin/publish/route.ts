import { z } from "zod";
import { adminRoute, json } from "@/lib/server/guard";
import { publish } from "@/lib/server/content";

export const dynamic = "force-dynamic";

const schema = z.object({
  scope: z.object({ screenIds: z.array(z.string().max(80)).max(200), campaigns: z.boolean(), settings: z.boolean() }),
  notes: z.string().max(500).default(""),
  baseRevision: z.number().int().nonnegative(),
});

export const POST = adminRoute(async (req, user) => {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Pedido de publicação inválido." }, 400);
  const r = await publish(parsed.data.scope, parsed.data.notes, user, parsed.data.baseRevision);
  if (!r.ok) return json(r, r.conflict ? 409 : 422);
  return json(r);
});
