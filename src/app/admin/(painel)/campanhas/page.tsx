"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Megaphone, MonitorPlay, Plus, Trash2, X } from "lucide-react";
import type { Campaign } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Empty, Field, Modal, PageHeader, Pill, Section, Select, TextArea, TextInput, Toggle, useFeedback } from "@/components/admin/ui";
import { PieceThumb } from "@/components/admin/previews";
import { PiecePickerModal } from "@/components/admin/PiecePickerModal";
import { campaignStatus, type CampaignStatus } from "@/lib/engine/schedule";
import { newCampaign } from "@/lib/factories";
import { WEEKDAY_LABELS, formatDateBR } from "@/lib/time";
import { cn } from "@/lib/utils";

const STATUS_INFO: Record<CampaignStatus, { label: string; tone: "ok" | "info" | "neutral" | "warn" }> = {
  "em-exibicao": { label: "Em exibição", tone: "ok" },
  programada: { label: "Programada", tone: "info" },
  "fora-do-horario": { label: "Ativa · fora do horário", tone: "warn" },
  encerrada: { label: "Encerrada", tone: "neutral" },
  desativada: { label: "Desativada", tone: "neutral" },
};

const CATEGORY = [
  { value: "institucional", label: "Institucional" },
  { value: "sazonal", label: "Sazonal" },
  { value: "prevencao", label: "Prevenção" },
  { value: "servico", label: "Divulgação de serviço" },
  { value: "data-comemorativa", label: "Data comemorativa" },
];

export default function CampanhasPage() {
  const { working, update } = useAdmin();
  const { confirm } = useFeedback();
  const [editing, setEditing] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const tz = working.settings.playback.timezone;
  const c = working.campaigns.find((x) => x.id === editing);

  const set = (fn: (c: Campaign) => void) =>
    update((d) => {
      const x = d.campaigns.find((y) => y.id === editing);
      if (x) {
        fn(x);
        x.updatedAt = new Date().toISOString();
      }
    });

  const sorted = [...working.campaigns].sort((a, b) => a.startDate.localeCompare(b.startDate));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campanhas"
        subtitle="Agende campanhas com antecedência: elas entram e saem da reprodução sozinhas nas datas publicadas (fuso America/Bahia)."
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              const n = newCampaign(working);
              update((d) => void d.campaigns.push(n));
              setEditing(n.id);
            }}
          >
            <Plus size={16} /> Nova campanha
          </button>
        }
      />

      {sorted.length === 0 ? (
        <Empty icon={<Megaphone />} title="Nenhuma campanha" text="Crie campanhas como Outubro Rosa, Dia Mundial da Coluna ou prevenção de quedas." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {sorted.map((x) => {
            const st = campaignStatus(x, now, tz);
            const first = working.pieces.find((p) => p.id === x.pieceIds[0]);
            return (
              <button key={x.id} onClick={() => setEditing(x.id)} className="card flex gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="w-44 shrink-0">
                  {first ? <PieceThumb piece={first} data={working} orientation="horizontal" /> : <div className="aspect-video rounded-lg bg-mist" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-display text-[16px] font-semibold">{x.name}</p>
                    <Pill tone={STATUS_INFO[st].tone} dot>
                      {STATUS_INFO[st].label}
                    </Pill>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{x.description || "Sem descrição"}</p>
                  <p className="mt-2 text-[12.5px]">
                    {formatDateBR(x.startDate)} a {formatDateBR(x.endDate)}
                    {x.dailyStart && x.dailyEnd ? ` · ${x.dailyStart}–${x.dailyEnd}` : ""}
                  </p>
                  <p className="text-[12.5px] text-muted">
                    {x.pieceIds.length} peça(s) · {x.mode === "intercalar" ? `intercalada a cada ${x.interval}` : x.mode === "bloco" ? "bloco no início do ciclo" : "exclusiva"} · prioridade {x.priority}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(c)}
        onClose={() => setEditing(null)}
        title={c?.name ?? ""}
        wide
        footer={
          c && (
            <>
              <button
                className="btn btn-danger mr-auto"
                onClick={async () => {
                  if (!(await confirm({ title: "Excluir campanha?", text: "As peças continuam na biblioteca.", danger: true, confirmLabel: "Excluir" }))) return;
                  update((d) => void (d.campaigns = d.campaigns.filter((y) => y.id !== c.id)));
                  setEditing(null);
                }}
              >
                <Trash2 size={15} /> Excluir
              </button>
              <Link className="btn btn-ghost" href={`/admin/previa?data=${c.startDate}T10:00&fonte=rascunho`}>
                <MonitorPlay size={15} /> Simular na prévia
              </Link>
              <button className="btn btn-primary" disabled={c.endDate < c.startDate} onClick={() => setEditing(null)}>
                Concluir
              </button>
            </>
          )
        }
      >
        {c && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nome" className="sm:col-span-2">
                <TextInput value={c.name} onChange={(e) => set((x) => void (x.name = e.target.value))} />
              </Field>
              <Field label="Descrição" className="sm:col-span-2">
                <TextArea rows={2} value={c.description} onChange={(e) => set((x) => void (x.description = e.target.value))} />
              </Field>
              <Field label="Categoria">
                <Select value={c.category} onChange={(e) => set((x) => void (x.category = e.target.value as Campaign["category"]))} options={CATEGORY} />
              </Field>
              <Field label="Prioridade (1 a 10)" hint="Define a ordem entre campanhas simultâneas.">
                <TextInput type="number" min={1} max={10} value={c.priority} onChange={(e) => set((x) => void (x.priority = Math.max(1, Math.min(10, Number(e.target.value) || 5))))} />
              </Field>
              <Field label="Data inicial">
                <TextInput type="date" value={c.startDate} onChange={(e) => set((x) => void (x.startDate = e.target.value))} />
              </Field>
              <Field label="Data final" hint={c.endDate < c.startDate ? "A data final precisa ser igual ou posterior à inicial." : undefined}>
                <TextInput type="date" value={c.endDate} onChange={(e) => set((x) => void (x.endDate = e.target.value))} />
              </Field>
              <Field label="Horário diário (opcional)">
                <div className="flex items-center gap-2">
                  <input type="time" className="input" value={c.dailyStart ?? ""} onChange={(e) => set((x) => void (x.dailyStart = e.target.value || undefined))} />
                  <span className="text-muted">até</span>
                  <input type="time" className="input" value={c.dailyEnd ?? ""} onChange={(e) => set((x) => void (x.dailyEnd = e.target.value || undefined))} />
                </div>
              </Field>
              <Field label="Dias da semana">
                <div className="flex flex-wrap gap-1 pt-1">
                  {WEEKDAY_LABELS.map((w, d) => (
                    <button
                      key={d}
                      onClick={() =>
                        set((x) => {
                          x.weekdays = x.weekdays.includes(d) ? x.weekdays.filter((y) => y !== d) : [...x.weekdays, d].sort();
                        })
                      }
                      className={cn("rounded-lg px-2.5 py-1.5 text-[12px] font-semibold", c.weekdays.includes(d) ? "bg-deep text-white" : "bg-white text-muted ring-1 ring-line")}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Forma de exibição">
                <Select
                  value={c.mode}
                  onChange={(e) => set((x) => void (x.mode = e.target.value as Campaign["mode"]))}
                  options={[
                    { value: "intercalar", label: "Intercalar com a programação" },
                    { value: "bloco", label: "Bloco no início de cada ciclo" },
                    { value: "exclusiva", label: "Exclusiva (substitui a programação)" },
                  ]}
                />
              </Field>
              {c.mode === "intercalar" && (
                <Field label="Inserir a cada N peças">
                  <TextInput type="number" min={1} max={20} value={c.interval} onChange={(e) => set((x) => void (x.interval = Math.max(1, Math.min(20, Number(e.target.value) || 4))))} />
                </Field>
              )}
              <Field label="Cor da campanha">
                <input type="color" value={c.accentColor ?? "#178C9C"} onChange={(e) => set((x) => void (x.accentColor = e.target.value.toUpperCase()))} className="h-9 w-14 cursor-pointer rounded-lg border border-line" />
              </Field>
              <div className="sm:col-span-2">
                <Toggle checked={c.enabled} onChange={(v) => set((x) => void (x.enabled = v))} label="Campanha habilitada" hint="Desabilitada, não é exibida mesmo dentro do período." />
              </div>
            </div>

            <div className="rounded-2xl border border-line p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-display text-[15px] font-semibold">Peças da campanha (ordem de reprodução)</p>
                <button className="btn btn-ghost btn-sm" onClick={() => setPicker(true)}>
                  <Plus size={14} /> Adicionar peça
                </button>
              </div>
              {c.pieceIds.length === 0 && <p className="text-[13px] text-muted">Nenhuma peça. Crie uma peça com o template “Campanha” em Peças.</p>}
              <div className="space-y-2">
                {c.pieceIds.map((pid, i) => {
                  const p = working.pieces.find((x) => x.id === pid);
                  return (
                    <div key={pid + i} className="flex items-center gap-3 rounded-xl bg-mist p-2">
                      <div className="w-28 shrink-0">{p && <PieceThumb piece={p} data={working} orientation="horizontal" />}</div>
                      <div className="min-w-0 flex-1">
                        <Link href={`/admin/pecas/${pid}`} className="block truncate text-[13.5px] font-semibold hover:underline">
                          {p?.name ?? "Peça removida"}
                        </Link>
                        {p && p.approval.requiresApproval && p.approval.status !== "aprovado" && <span className="text-[12px] font-semibold text-warn">Precisa de aprovação para publicar</span>}
                      </div>
                      <button className="icon-btn" disabled={i === 0} onClick={() => set((x) => void x.pieceIds.splice(i - 1, 0, x.pieceIds.splice(i, 1)[0]))}>
                        <ArrowUp size={15} />
                      </button>
                      <button className="icon-btn" disabled={i === c.pieceIds.length - 1} onClick={() => set((x) => void x.pieceIds.splice(i + 1, 0, x.pieceIds.splice(i, 1)[0]))}>
                        <ArrowDown size={15} />
                      </button>
                      <button className="icon-btn" onClick={() => set((x) => void x.pieceIds.splice(i, 1))}>
                        <X size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Unidades participantes" hint="Nenhuma marcada = todas.">
                <div className="space-y-1 pt-1">
                  {working.units.map((u) => (
                    <label key={u.id} className="flex items-center gap-2 text-[13.5px]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#0C5E6B]"
                        checked={c.unitIds.includes(u.id)}
                        onChange={(e) => set((x) => void (x.unitIds = e.target.checked ? [...x.unitIds, u.id] : x.unitIds.filter((y) => y !== u.id)))}
                      />
                      {u.name}
                    </label>
                  ))}
                </div>
              </Field>
              <Field label="Telas participantes" hint="Nenhuma marcada = todas as telas das unidades.">
                <div className="space-y-1 pt-1">
                  {working.screens.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-[13.5px]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#0C5E6B]"
                        checked={c.screenIds.includes(s.id)}
                        onChange={(e) => set((x) => void (x.screenIds = e.target.checked ? [...x.screenIds, s.id] : x.screenIds.filter((y) => y !== s.id)))}
                      />
                      {s.name}
                    </label>
                  ))}
                </div>
              </Field>
              <Field label="Orientações">
                <div className="space-y-1 pt-1">
                  {(["horizontal", "vertical"] as const).map((o) => (
                    <label key={o} className="flex items-center gap-2 text-[13.5px]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#0C5E6B]"
                        checked={c.orientations.includes(o)}
                        onChange={(e) =>
                          set((x) => {
                            const next = e.target.checked ? [...new Set([...x.orientations, o])] : x.orientations.filter((y) => y !== o);
                            if (next.length) x.orientations = next;
                          })
                        }
                      />
                      {o === "horizontal" ? "Horizontal 16:9" : "Vertical 9:16"}
                    </label>
                  ))}
                </div>
              </Field>
            </div>
            <p className="rounded-2xl bg-pale p-3 text-[12.5px]">
              Status agora: <strong>{STATUS_INFO[campaignStatus(c, now, tz)].label}</strong>. A campanha só chega às TVs depois de publicada (marque “Campanhas e agendamentos” na publicação). A partir daí, início e fim
              acontecem sozinhos, sem nova publicação. Não divulgue descontos ou condições comerciais não autorizadas.
            </p>
          </div>
        )}
      </Modal>
      <PiecePickerModal
        open={picker}
        onClose={() => setPicker(false)}
        exclude={c?.pieceIds}
        onPick={(id) => {
          set((x) => void x.pieceIds.push(id));
          setPicker(false);
        }}
      />
    </div>
  );
}
