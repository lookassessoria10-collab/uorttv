import "server-only";

/** Variáveis de ambiente (somente no servidor). Nunca registre os valores em logs. */
export const env = {
  githubToken: process.env.GITHUB_TOKEN ?? "",
  githubOwner: process.env.GITHUB_OWNER ?? "",
  githubRepo: process.env.GITHUB_REPO ?? "",
  githubBranch: process.env.GITHUB_BRANCH || "main",
  adminUser: process.env.ADMIN_USER ?? "",
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH ?? "",
  sessionSecret: process.env.SESSION_SECRET ?? "",
  appUrl: process.env.APP_URL ?? "",
  isProd: process.env.NODE_ENV === "production",
  onVercel: Boolean(process.env.VERCEL),
};

export function githubConfigured(): boolean {
  return Boolean(env.githubToken && env.githubOwner && env.githubRepo);
}

/** Problemas de configuração exibidos no painel (sem revelar valores). */
export function configProblems(): string[] {
  const p: string[] = [];
  if (!env.adminUser || !env.adminPasswordHash) p.push("ADMIN_USER e ADMIN_PASSWORD_HASH não configurados: o login está bloqueado.");
  if (!env.sessionSecret || env.sessionSecret.length < 32) p.push("SESSION_SECRET ausente ou curto (mínimo de 32 caracteres).");
  if (env.onVercel && !githubConfigured())
    p.push("GITHUB_TOKEN, GITHUB_OWNER e GITHUB_REPO não configurados: na Vercel o painel não consegue salvar nem publicar.");
  return p;
}
