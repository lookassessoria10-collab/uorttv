"use client";
import { Loader2, Lock } from "lucide-react";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const params = useSearchParams();
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user, password }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Não foi possível entrar.");
      const next = params.get("next");
      window.location.href = next && next.startsWith("/admin") ? next : "/admin";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card w-full max-w-sm space-y-5 p-8">
      <div className="space-y-4 text-center">
        <img src="/brand/uort-logo.png" alt="UORT Ortopedia e Traumatologia" className="mx-auto h-14 w-auto" />
        <div>
          <h1 className="font-display text-[22px] font-semibold">UORT TV</h1>
          <p className="text-[14px] text-muted">Acesso ao painel de comunicação</p>
        </div>
      </div>
      <label className="block">
        <span className="label">Usuário</span>
        <input className="input" autoComplete="username" value={user} onChange={(e) => setUser(e.target.value)} required />
      </label>
      <label className="block">
        <span className="label">Senha</span>
        <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>
      {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13.5px] text-danger">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />} Entrar
      </button>
      <p className="text-center text-[12px] text-muted">As TVs não precisam de login: o player é aberto pelo endereço público de cada tela.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(120%_80%_at_80%_0%,#e6f3f5_0%,#f3f7f8_55%)] p-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
