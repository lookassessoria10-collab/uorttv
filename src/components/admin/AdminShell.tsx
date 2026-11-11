"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Building2,
  CalendarClock,
  Clapperboard,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Megaphone,
  MonitorPlay,
  Monitor,
  RotateCcw,
  Save,
  Send,
  Settings,
  AlertTriangle,
} from "lucide-react";
import { AdminProvider, useAdmin } from "./store";
import { FeedbackProvider, Pill, useFeedback } from "./ui";
import { PublishDialog } from "./PublishDialog";
import { cn } from "@/lib/utils";
import type { PublishState } from "@/types";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/pecas", label: "Peças", icon: Layers },
  { href: "/admin/midias", label: "Mídias", icon: ImageIcon },
  { href: "/admin/campanhas", label: "Campanhas", icon: Megaphone },
  { href: "/admin/programacao", label: "Programação", icon: CalendarClock },
  { href: "/admin/previa", label: "Pré-visualização", icon: MonitorPlay },
  { href: "/admin/telas", label: "Telas", icon: Monitor },
  { href: "/admin/unidades", label: "Unidades", icon: Building2 },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

export const STATUS_LABEL: Record<PublishState, { label: string; tone: "neutral" | "ok" | "warn" | "danger" | "info" | "draft" }> = {
  rascunho: { label: "Alterações não salvas", tone: "draft" },
  salvo: { label: "Rascunho salvo · não publicado", tone: "info" },
  publicando: { label: "Publicando…", tone: "warn" },
  "aguardando-implantacao": { label: "Aguardando implantação", tone: "warn" },
  publicado: { label: "Publicado", tone: "ok" },
  erro: { label: "Erro", tone: "danger" },
};

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, error, status, dirty, saving, save, discard, user, lastError, storage, problems, pendingDeploy, reload } = useAdmin();
  const { toast, confirm } = useFeedback();
  const [publishOpen, setPublishOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const logout = async () => {
    if (dirty && !(await confirm({ title: "Sair sem salvar?", text: "Há alterações não salvas no rascunho. Elas ficam guardadas neste navegador.", confirmLabel: "Sair" }))) return;
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };

  const st = STATUS_LABEL[status];

  return (
    <div className="admin-shell flex min-h-screen bg-[#f3f7f8]">
      {/* Navegação lateral */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-line bg-white/90 px-4 py-6 backdrop-blur transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          navOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Link href="/admin" className="mb-6 block px-2" onClick={() => setNavOpen(false)}>
          <img src="/brand/uort-logo.png" alt="UORT Ortopedia e Traumatologia" className="h-11 w-auto" />
        </Link>
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-mist px-3 py-3 ring-1 ring-line">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-deep ring-1 ring-line">
            <Clapperboard size={18} />
          </span>
          <span>
            <span className="block font-display text-[15px] font-semibold leading-tight">UORT TV</span>
            <span className="block text-[12px] text-muted">Sinalização digital</span>
          </span>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5">
          {NAV.map((n) => {
            const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setNavOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-medium transition-colors",
                  active ? "bg-deep text-white shadow-[0_10px_24px_-14px_rgba(12,94,107,.9)]" : "text-ink/80 hover:bg-pale hover:text-ink",
                )}
              >
                <n.icon size={18} strokeWidth={1.8} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-4 rounded-2xl bg-mist px-3 py-3 text-[12px] text-muted ring-1 ring-line">
          <p>
            Armazenamento: <strong className="text-ink">{storage.mode === "github" ? "GitHub" : "arquivos locais"}</strong>
          </p>
          <p className="mt-0.5 truncate">Usuário: {user || "—"}</p>
        </div>
      </aside>
      {navOpen && <div className="fixed inset-0 z-30 bg-petrol/30 lg:hidden" onClick={() => setNavOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Cabeçalho */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-line bg-white/85 px-4 py-3 backdrop-blur lg:px-8">
          <button className="icon-btn lg:hidden" onClick={() => setNavOpen(true)} aria-label="Abrir menu">
            <Menu size={20} />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <Pill tone={st.tone} dot>
              {st.label}
            </Pill>
            {pendingDeploy && <span className="hidden text-[12px] text-muted md:inline">Versão v{pendingDeploy.version} enviada; implantação ainda não confirmada.</span>}
          </div>
          <div className="ml-auto flex items-center gap-2">
            {dirty && (
              <button className="btn btn-ghost btn-sm" onClick={discard} disabled={saving}>
                <RotateCcw size={15} /> Descartar
              </button>
            )}
            <button
              className="btn btn-ghost btn-sm"
              disabled={!dirty || saving}
              onClick={async () => {
                if (await save()) toast("Rascunho salvo. As TVs continuam com a versão publicada.");
              }}
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Salvar rascunho
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setPublishOpen(true)} disabled={!ready || saving}>
              <Send size={15} /> Publicar
            </button>
            <button className="icon-btn" onClick={logout} aria-label="Sair" title="Sair">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        {(lastError || problems.length > 0) && (
          <div className="space-y-2 px-4 pt-4 lg:px-8">
            {lastError && (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft px-4 py-3 text-[14px] text-danger">
                <AlertTriangle size={16} /> {lastError}
                <button className="btn btn-danger btn-sm ml-auto" onClick={() => reload()}>
                  Recarregar dados
                </button>
              </div>
            )}
            {problems.map((p, i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl bg-warn-soft px-4 py-3 text-[13.5px] text-warn">
                <AlertTriangle size={16} /> {p}
              </div>
            ))}
          </div>
        )}

        <main className="flex-1 px-4 py-6 lg:px-8">
          {error ? (
            <div className="card p-6 text-danger">{error}</div>
          ) : !ready ? (
            <div className="flex items-center gap-3 p-6 text-muted">
              <Loader2 className="animate-spin" size={18} /> Carregando dados…
            </div>
          ) : (
            children
          )}
        </main>
      </div>
      {ready && <PublishDialog open={publishOpen} onClose={() => setPublishOpen(false)} />}
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <FeedbackProvider>
      <AdminProvider>
        <Shell>{children}</Shell>
      </AdminProvider>
    </FeedbackProvider>
  );
}

/** Abre o diálogo de publicação a partir de outras páginas. */
export function usePublishDialog() {
  const [open, setOpen] = useState(false);
  const [screens, setScreens] = useState<string[] | undefined>();
  return {
    open: (ids?: string[]) => {
      setScreens(ids);
      setOpen(true);
    },
    element: <PublishDialog open={open} onClose={() => setOpen(false)} initialScreens={screens} />,
  };
}
