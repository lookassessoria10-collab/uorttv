"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarClock, ExternalLink, Image as ImageIcon, Layers, Megaphone, Monitor, Building2, ShieldCheck, UploadCloud } from "lucide-react";
import { useAdmin } from "@/components/admin/store";
import { Pill, Section } from "@/components/admin/ui";
import { PieceThumb } from "@/components/admin/previews";
import { STATUS_LABEL } from "@/components/admin/AdminShell";
import { campaignStatus } from "@/lib/engine/schedule";
import { formatDateTime } from "@/lib/utils";
import { formatDateBR } from "@/lib/time";

function Stat({ icon: Icon, label, value, note, tone }: { icon: typeof Layers; label: string; value: string | number; note?: string; tone?: "ok" | "info" | "warn" }) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pale text-deep">
        <Icon size={20} strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        <p className="font-display text-[26px] font-semibold leading-tight">{value}</p>
        {note && (
          <p className={tone === "ok" ? "text-[12.5px] font-medium text-ok" : tone === "warn" ? "text-[12.5px] font-medium text-warn" : "text-[12.5px] text-muted"}>{note}</p>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { working: d, published, deployed, status, pendingDeploy, server } = useAdmin();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const tz = d.settings.playback.timezone;
  const camp = useMemo(() => d.campaigns.map((c) => ({ c, st: campaignStatus(c, now, tz) })), [d.campaigns, now, tz]);
  const active = camp.filter((x) => x.st === "em-exibicao" || x.st === "fora-do-horario");
  const scheduled = camp.filter((x) => x.st === "programada");
  const pending = d.pieces.filter((p) => !p.archived && p.approval.requiresApproval && p.approval.status !== "aprovado");
  const horizontal = d.screens.find((s) => s.orientation === "horizontal");
  const vertical = d.screens.find((s) => s.orientation === "vertical");
  const last = published?.history[0];
  const st = STATUS_LABEL[status];
  const playlist = d.playlists.find((p) => p.id === horizontal?.playlistId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] font-semibold tracking-tight">Portal UORT TV</h1>
          <p className="text-[15px] text-muted">Gestão de conteúdo e programação das telas da UORT.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {horizontal && (
            <a className="btn btn-ghost" href={`/tv/${horizontal.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> Player horizontal
            </a>
          )}
          {vertical && (
            <a className="btn btn-ghost" href={`/tv/${vertical.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> Player vertical
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Megaphone} label="Campanhas ativas" value={active.length} note={`${scheduled.length} programada(s)`} tone="ok" />
        <Stat icon={Layers} label="Peças" value={d.pieces.filter((p) => !p.archived).length} note={pending.length ? `${pending.length} aguardando aprovação` : "Nenhuma pendente"} tone={pending.length ? "warn" : "ok"} />
        <Stat icon={ImageIcon} label="Mídias" value={d.media.filter((m) => !m.archived).length} note={`${d.media.filter((m) => m.authorization === "pendente").length} com autorização pendente`} />
        <Stat icon={Monitor} label="Telas cadastradas" value={d.screens.length} note={`${d.screens.filter((s) => s.status === "ativa").length} configuradas como ativas`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Section
          title="Publicação"
          description="Diferença entre o rascunho, a versão publicada e a versão que o site está servindo."
          actions={<Pill tone={st.tone} dot>{st.label}</Pill>}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-mist p-4 ring-1 ring-line">
              <p className="text-[12.5px] font-medium text-muted">Última publicação</p>
              <p className="font-display text-[20px] font-semibold">{last ? formatDateTime(last.publishedAt) : "—"}</p>
              <p className="text-[12.5px] text-muted">{last ? `${last.publishedBy}${last.notes ? ` · ${last.notes}` : ""}` : ""}</p>
            </div>
            <div className="rounded-2xl bg-mist p-4 ring-1 ring-line">
              <p className="text-[12.5px] font-medium text-muted">Versão publicada</p>
              <p className="font-display text-[20px] font-semibold">v{published?.version ?? "—"}</p>
              <p className="truncate text-[12.5px] text-muted">{published?.versionId}</p>
            </div>
            <div className="rounded-2xl bg-mist p-4 ring-1 ring-line">
              <p className="text-[12.5px] font-medium text-muted">Versão no ar (implantada)</p>
              <p className="font-display text-[20px] font-semibold">v{deployed?.version ?? "—"}</p>
              <p className="text-[12.5px] text-muted">{pendingDeploy ? "Implantação ainda não confirmada" : "Confirmada pelo próprio site"}</p>
            </div>
          </div>
          <p className="mt-4 text-[12.5px] text-muted">
            Rascunho na revisão {server?.revision}. O status das telas abaixo é o da configuração publicada; a UORT TV não monitora se cada aparelho está ligado ou conectado.
          </p>
        </Section>

        <Section title="Aprovações pendentes" description="Conteúdos clínicos só podem ser publicados depois de aprovados." actions={<ShieldCheck size={18} className="text-teal" />}>
          {pending.length === 0 ? (
            <p className="text-[14px] text-muted">Nenhuma peça clínica aguardando revisão.</p>
          ) : (
            <ul className="space-y-2">
              {pending.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/pecas/${p.id}`} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 hover:bg-mist">
                    <span className="truncate text-[14px] font-medium">{p.name}</span>
                    <Pill tone={p.approval.status === "reprovado" ? "danger" : "warn"}>{p.approval.status === "em-revisao" ? "Em revisão" : p.approval.status}</Pill>
                  </Link>
                </li>
              ))}
              {pending.length > 6 && <li className="px-3 text-[13px] text-muted">+{pending.length - 6} peça(s)</li>}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Section
          title="Programação da recepção"
          description={playlist ? `${playlist.name} · ${playlist.items.filter((i) => !i.hidden).length} peças` : "Sem playlist"}
          actions={
            <Link href="/admin/programacao" className="btn btn-ghost btn-sm">
              Editar programação <ArrowRight size={15} />
            </Link>
          }
        >
          <div className="flex gap-3 overflow-x-auto pb-2">
            {playlist?.items
              .filter((i) => !i.hidden)
              .slice(0, 10)
              .map((it, idx) => {
                const p = d.pieces.find((x) => x.id === it.pieceId);
                if (!p) return null;
                return (
                  <div key={it.uid} className="w-[180px] shrink-0">
                    <PieceThumb piece={p} data={d} orientation="horizontal" />
                    <p className="mt-1.5 truncate text-[12.5px] font-medium">
                      <span className="mr-1 rounded bg-pale px-1.5 text-teal-ink">{idx + 1}</span>
                      {p.name.replace(/^\d+\s·\s/, "")}
                    </p>
                    <p className="text-[12px] text-muted">{it.durationSec ?? p.durationSec} s</p>
                  </div>
                );
              })}
          </div>
        </Section>

        <div className="space-y-6">
          <Section title="Campanhas" actions={<Link href="/admin/campanhas" className="text-[13px] font-semibold text-teal-ink">Ver todas →</Link>}>
            <ul className="space-y-2">
              {camp.slice(0, 4).map(({ c, st: s }) => (
                <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium">{c.name}</span>
                    <span className="text-[12px] text-muted">
                      {formatDateBR(c.startDate)} – {formatDateBR(c.endDate)}
                    </span>
                  </span>
                  <Pill tone={s === "em-exibicao" ? "ok" : s === "programada" ? "info" : "neutral"} dot>
                    {s === "em-exibicao" ? "Em exibição" : s === "programada" ? "Programada" : s === "fora-do-horario" ? "Fora do horário" : s === "encerrada" ? "Encerrada" : "Desativada"}
                  </Pill>
                </li>
              ))}
              {!camp.length && <li className="text-[14px] text-muted">Nenhuma campanha cadastrada.</li>}
            </ul>
          </Section>
          <Section title="Telas" actions={<Link href="/admin/telas" className="text-[13px] font-semibold text-teal-ink">Gerenciar →</Link>}>
            <ul className="space-y-2">
              {d.screens.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium">{s.name}</span>
                    <span className="text-[12px] text-muted">{d.units.find((u) => u.id === s.unitId)?.name}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Pill tone="neutral">{s.orientation === "horizontal" ? "16:9" : "9:16"}</Pill>
                    <Pill tone={s.status === "ativa" ? "ok" : "neutral"}>{s.status === "ativa" ? "Ativa" : s.status === "manutencao" ? "Manutenção" : "Inativa"}</Pill>
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { href: "/admin/pecas/nova", label: "Nova peça", icon: Layers },
          { href: "/admin/midias", label: "Enviar mídias", icon: UploadCloud },
          { href: "/admin/campanhas", label: "Agendar campanha", icon: CalendarClock },
          { href: "/admin/unidades", label: `Unidades (${d.units.length})`, icon: Building2 },
        ].map((a) => (
          <Link key={a.href} href={a.href} className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
            <a.icon size={18} className="text-teal" />
            <span className="text-[14.5px] font-semibold">{a.label}</span>
            <ArrowRight size={16} className="ml-auto text-muted" />
          </Link>
        ))}
      </div>
    </div>
  );
}
