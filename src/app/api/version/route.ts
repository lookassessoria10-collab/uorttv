import { getDeployedStore } from "@/lib/server/content";

export const dynamic = "force-dynamic";

/** Versão publicada que esta implantação está servindo (usada para confirmar a implantação). */
export async function GET() {
  const s = await getDeployedStore();
  return Response.json(
    { version: s.version, versionId: s.versionId, publishedAt: s.publishedAt, deploymentId: process.env.VERCEL_DEPLOYMENT_ID ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
