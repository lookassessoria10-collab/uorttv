import "server-only";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";
import { env } from "./env";
import { ConflictError } from "./repository";

export async function currentUser(): Promise<string | null> {
  const jar = await cookies();
  const s = await verifySession(jar.get(SESSION_COOKIE)?.value, env.sessionSecret);
  return s?.u ?? null;
}

/** Bloqueia requisições de gravação vindas de outra origem (CSRF), além do SameSite do cookie. */
function sameOrigin(req: NextRequest): boolean {
  if (req.method === "GET" || req.method === "HEAD") return true;
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/** Envolve uma rota administrativa: exige sessão válida, mesma origem e trata erros comuns. */
export function adminRoute<C>(handler: (req: NextRequest, user: string, ctx: C) => Promise<Response>) {
  return async (req: NextRequest, ctx: C) => {
    const user = await currentUser();
    if (!user) return json({ error: "Sessão expirada. Entre novamente." }, 401);
    if (!sameOrigin(req)) return json({ error: "Origem não permitida." }, 403);
    try {
      return await handler(req, user, ctx);
    } catch (e) {
      if (e instanceof ConflictError) return json({ error: e.message, conflict: true, current: e.current }, 409);
      const msg = e instanceof Error ? e.message : "Erro inesperado";
      console.error("[UORT TV] erro na rota administrativa:", msg.replace(/gh[pousr]_[A-Za-z0-9]+/g, "***"));
      return json({ error: msg.replace(/gh[pousr]_[A-Za-z0-9]+/g, "***") }, 500);
    }
  };
}
