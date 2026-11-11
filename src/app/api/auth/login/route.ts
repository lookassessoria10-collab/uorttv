import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { env } from "@/lib/server/env";
import { safeEqual, verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE, SESSION_TTL_SEC, signSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

// Limite de tentativas por IP (memória da instância; complementa o atraso fixo por tentativa).
const attempts = new Map<string, number[]>();
const WINDOW_MS = 15 * 60_000;
const MAX_ATTEMPTS = 6;

const bodySchema = z.object({ user: z.string().min(1).max(80), password: z.string().min(1).max(200) });

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const list = (attempts.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_ATTEMPTS) {
    return NextResponse.json({ error: "Muitas tentativas. Aguarde 15 minutos e tente novamente." }, { status: 429 });
  }

  if (!env.adminUser || !env.adminPasswordHash || env.sessionSecret.length < 32) {
    return NextResponse.json(
      { error: "Login não configurado. Defina ADMIN_USER, ADMIN_PASSWORD_HASH e SESSION_SECRET (veja o README)." },
      { status: 503 },
    );
  }

  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (origin && new URL(origin).host !== host) return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  } catch {
    return NextResponse.json({ error: "Origem inválida." }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  await new Promise((r) => setTimeout(r, 400)); // atraso fixo: dificulta tentativas em série
  if (!parsed.success) return NextResponse.json({ error: "Informe usuário e senha." }, { status: 400 });

  const userOk = safeEqual(parsed.data.user.trim().toLowerCase(), env.adminUser.trim().toLowerCase());
  const passOk = await verifyPassword(parsed.data.password, env.adminPasswordHash);
  if (!userOk || !passOk) {
    list.push(now);
    attempts.set(ip, list);
    return NextResponse.json({ error: "Usuário ou senha incorretos." }, { status: 401 });
  }
  attempts.delete(ip);

  const token = await signSession({ u: env.adminUser, exp: Math.floor(now / 1000) + SESSION_TTL_SEC }, env.sessionSecret);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    path: "/",
    maxAge: SESSION_TTL_SEC,
  });
  return res;
}
