"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import type { HoursRow, Media, Settings } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Field, PageHeader, Section, Select, TextArea, TextInput, Toggle } from "@/components/admin/ui";
import { MediaPicker, MediaThumb } from "@/components/admin/media";
import { TRANSITION_PRESETS } from "@/components/player/Slide";
import { medicalLine, whatsappLink } from "@/lib/manifest";
import { WEEKDAY_LABELS, formatHour } from "@/lib/time";
import { cn, uid, uniqueId } from "@/lib/utils";

const TABS = [
  { id: "clinica", label: "Clínica e marca" },
  { id: "contato", label: "Contato e links" },
  { id: "horarios", label: "Horários" },
  { id: "convenios", label: "Convênios" },
  { id: "registro", label: "Registro médico" },
  { id: "reproducao", label: "Reprodução e contingência" },
] as const;

function HoursEditor({ rows, onChange }: { rows: HoursRow[]; onChange: (r: HoursRow[]) => void }) {
  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={i} className="grid items-center gap-2 rounded-xl bg-mist p-3 md:grid-cols-[1.1fr_1.5fr_auto_auto_auto]">
          <TextInput value={r.label} placeholder="Ex.: Segunda a sexta" onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
          <div className="flex flex-wrap gap-1">
            {WEEKDAY_LABELS.map((w, d) => (
              <button
                key={d}
                onClick={() =>
                  onChange(rows.map((x, j) => (j === i ? { ...x, weekdays: x.weekdays.includes(d) ? x.weekdays.filter((y) => y !== d) : [...x.weekdays, d].sort() } : x)))
                }
                className={cn("rounded-lg px-2 py-1 text-[12px] font-semibold", r.weekdays.includes(d) ? "bg-deep text-white" : "bg-white text-muted ring-1 ring-line")}
              >
                {w}
              </button>
            ))}
          </div>
          <input type="time" className="input !w-auto" value={r.open} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)))} />
          <input type="time" className="input !w-auto" value={r.close} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)))} />
          <button className="icon-btn" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label="Remover">
            <X size={15} />
          </button>
        </div>
      ))}
      <button className="btn btn-ghost btn-sm" onClick={() => onChange([...rows, { label: "", weekdays: [1, 2, 3, 4, 5], open: "08:00", close: "18:00" }])}>
        <Plus size={14} /> Adicionar faixa
      </button>
    </div>
  );
}

export default function ConfiguracoesPage() {
  const { working, update } = useAdmin();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("clinica");
  const [picker, setPicker] = useState<null | ((m: Media) => void)>(null);
  const s = working.settings;
  const set = (fn: (s: Settings) => void) => update((d) => fn(d.settings));
  const media = (id?: string) => working.media.find((m) => m.id === id);

  const logoSlot = (label: string, key: "logoColorId" | "logoWhiteId", dark?: boolean) => {
    const m = media(s.brand[key]);
    return (
      <div className="rounded-2xl border border-line p-3">
        <p className="label">{label}</p>
        <div className={cn("flex h-24 items-center justify-center rounded-xl", dark ? "bg-petrol" : "checker")}>{m ? <MediaThumb m={m} className="!bg-transparent h-16 w-auto [&_img]:object-contain" /> : <span className="text-[12px] text-muted">Padrão do sistema</span>}</div>
        <button
          className="btn btn-ghost btn-sm mt-2"
          onClick={() =>
            setPicker(() => (mm: Media) => {
              set((x) => void (x.brand[key] = mm.id));
              setPicker(null);
            })
          }
        >
          Trocar arquivo
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Configurações" subtitle="Dados institucionais que alimentam os templates automaticamente. Textos personalizados das peças não são substituídos." />
      <div className="flex flex-wrap gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn("rounded-xl px-4 py-2 text-[14px] font-semibold", tab === t.id ? "bg-deep text-white" : "text-muted hover:bg-mist")}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "clinica" && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Section title="Clínica">
            <div className="grid gap-3">
              <Field label="Nome">
                <TextInput value={s.clinic.name} onChange={(e) => set((x) => void (x.clinic.name = e.target.value))} />
              </Field>
              <Field label="Nome curto">
                <TextInput value={s.clinic.shortName} onChange={(e) => set((x) => void (x.clinic.shortName = e.target.value))} />
              </Field>
              <Field label="Conceito / assinatura">
                <TextInput value={s.clinic.tagline} onChange={(e) => set((x) => void (x.clinic.tagline = e.target.value))} />
              </Field>
              <Field label="Mensagem institucional padrão">
                <TextArea rows={2} value={s.clinic.institutionalMessage} onChange={(e) => set((x) => void (x.clinic.institutionalMessage = e.target.value))} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Razão social">
                  <TextInput value={s.clinic.legalName} onChange={(e) => set((x) => void (x.clinic.legalName = e.target.value))} />
                </Field>
                <Field label="CNPJ">
                  <TextInput value={s.clinic.cnpj} onChange={(e) => set((x) => void (x.clinic.cnpj = e.target.value))} />
                </Field>
              </div>
              <Field label="Unidade principal (endereço padrão das peças)">
                <Select value={s.mainUnitId} onChange={(e) => set((x) => void (x.mainUnitId = e.target.value))} options={working.units.map((u) => ({ value: u.id, label: u.name }))} />
              </Field>
            </div>
          </Section>
          <Section title="Marca" description="Use o arquivo oficial do logotipo. Para TVs grandes, prefira PNG em alta resolução ou versão vetorial convertida.">
            <div className="grid gap-3 sm:grid-cols-2">
              {logoSlot("Logotipo colorido", "logoColorId")}
              {logoSlot("Logotipo branco", "logoWhiteId", true)}
            </div>
            <p className="label mt-4">Cores institucionais</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(Object.keys(s.brand.colors) as (keyof Settings["brand"]["colors"])[]).map((k) => (
                <label key={k} className="flex items-center gap-2 rounded-xl border border-line p-2">
                  <input type="color" value={s.brand.colors[k]} onChange={(e) => set((x) => void (x.brand.colors[k] = e.target.value.toUpperCase()))} className="h-8 w-10 cursor-pointer rounded-lg" />
                  <span className="text-[12px]">
                    <span className="block font-semibold capitalize">{{ petrol: "Petróleo", deep: "Profundo", teal: "Teal", cyan: "Ciano", pale: "Claro", mist: "Névoa", ink: "Texto" }[k]}</span>
                    <span className="text-muted">{s.brand.colors[k]}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Fonte dos títulos" hint="Onest (padrão da comunicação digital da UORT).">
                <Select value={s.brand.fonts.display} onChange={(e) => set((x) => void (x.brand.fonts.display = e.target.value as Settings["brand"]["fonts"]["display"]))} options={["Onest", "Manrope", "Inter"].map((f) => ({ value: f, label: f }))} />
              </Field>
              <Field label="Fonte dos textos">
                <Select value={s.brand.fonts.body} onChange={(e) => set((x) => void (x.brand.fonts.body = e.target.value as Settings["brand"]["fonts"]["body"]))} options={["Figtree", "Manrope", "Inter"].map((f) => ({ value: f, label: f }))} />
              </Field>
            </div>
            <p className="mt-2 text-[12px] text-muted">As fontes são distribuídas com o próprio sistema e funcionam sem internet. Se a UORT tiver fontes oficiais licenciadas, elas podem ser adicionadas ao projeto (veja o README).</p>
          </Section>
        </div>
      )}

      {tab === "contato" && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Section title="Contato" description="Usados nas peças com contato institucional e nos QR Codes.">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Telefone (exibição)" hint="Formato: (71) 3011-1719">
                <TextInput value={s.contact.phone} onChange={(e) => set((x) => void (x.contact.phone = e.target.value))} />
              </Field>
              <Field label="Telefone (internacional)">
                <TextInput value={s.contact.phoneE164} onChange={(e) => set((x) => void (x.contact.phoneE164 = e.target.value))} />
              </Field>
              <Field label="WhatsApp (exibição)" hint="Se for o mesmo número do telefone, as TVs mostram uma única linha.">
                <TextInput value={s.contact.whatsapp} onChange={(e) => set((x) => void (x.contact.whatsapp = e.target.value))} />
              </Field>
              <Field label="WhatsApp (somente números, com 55 e DDD)" hint={/^\d{12,13}$/.test(s.contact.whatsappNumber) ? "Número válido." : "Use 12 ou 13 dígitos, ex.: 557130111719"}>
                <TextInput value={s.contact.whatsappNumber} onChange={(e) => set((x) => void (x.contact.whatsappNumber = e.target.value.replace(/\D/g, "")))} />
              </Field>
              <Field label="Mensagem inicial do WhatsApp" className="sm:col-span-2">
                <TextInput value={s.contact.whatsappMessage} onChange={(e) => set((x) => void (x.contact.whatsappMessage = e.target.value))} />
              </Field>
              <Field label="E-mail">
                <TextInput value={s.contact.email} onChange={(e) => set((x) => void (x.contact.email = e.target.value))} />
              </Field>
            </div>
            <p className="mt-3 break-all rounded-xl bg-mist p-3 text-[12.5px]">
              Link do QR Code de WhatsApp:{" "}
              <a className="text-teal-ink underline" href={whatsappLink(s)} target="_blank" rel="noreferrer">
                {whatsappLink(s)}
              </a>
            </p>
          </Section>
          <Section title="Links" description="Destinos disponíveis para QR Codes. Não invente links: use somente endereços confirmados.">
            <div className="grid gap-3">
              <Field label="Site oficial">
                <TextInput value={s.links.site} onChange={(e) => set((x) => void (x.links.site = e.target.value))} />
              </Field>
              <Field label="Página de agendamento" hint="Deixe vazio se não houver.">
                <TextInput value={s.links.scheduling} onChange={(e) => set((x) => void (x.links.scheduling = e.target.value))} />
              </Field>
              <Field label="Instagram">
                <TextInput value={s.links.instagram} onChange={(e) => set((x) => void (x.links.instagram = e.target.value))} />
              </Field>
            </div>
          </Section>
        </div>
      )}

      {tab === "horarios" && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Section title="Pronto Atendimento Ortopédico" description="Não anuncie atendimento 24 horas. Estes horários aparecem nas peças de Pronto Atendimento.">
            <div className="space-y-3">
              <Field label="Nome do serviço">
                <TextInput value={s.urgentCare.name} onChange={(e) => set((x) => void (x.urgentCare.name = e.target.value))} />
              </Field>
              <HoursEditor rows={s.urgentCare.hours} onChange={(r) => set((x) => void (x.urgentCare.hours = r))} />
              <Field label="Aviso sobre agendamento">
                <TextInput value={s.urgentCare.noAppointmentNote} onChange={(e) => set((x) => void (x.urgentCare.noAppointmentNote = e.target.value))} />
              </Field>
              <div className="rounded-2xl border border-line p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[14px] font-semibold">Exceções (feriados, mudanças, suspensões)</p>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      set((x) =>
                        void x.urgentCare.exceptions.push({ id: uid("excecao"), date: new Date().toISOString().slice(0, 10), label: "Feriado", closed: true, noticeDaysBefore: 3 }),
                      )
                    }
                  >
                    <Plus size={14} /> Exceção
                  </button>
                </div>
                <p className="mb-2 text-[12px] text-muted">As TVs mostram um aviso nas peças de Pronto Atendimento a partir da antecedência escolhida.</p>
                <div className="space-y-2">
                  {s.urgentCare.exceptions.map((ex, i) => (
                    <div key={ex.id} className="grid items-center gap-2 rounded-xl bg-mist p-3 md:grid-cols-[auto_1fr_auto_auto_auto_auto]">
                      <input type="date" className="input !w-auto" value={ex.date} onChange={(e) => set((x) => void (x.urgentCare.exceptions[i].date = e.target.value))} />
                      <TextInput value={ex.label} onChange={(e) => set((x) => void (x.urgentCare.exceptions[i].label = e.target.value))} placeholder="Motivo" />
                      <label className="flex items-center gap-1.5 text-[13px]">
                        <input type="checkbox" checked={ex.closed} onChange={(e) => set((x) => void (x.urgentCare.exceptions[i].closed = e.target.checked))} /> Fechado
                      </label>
                      {!ex.closed ? (
                        <div className="flex items-center gap-1">
                          <input type="time" className="input !w-auto" value={ex.open ?? ""} onChange={(e) => set((x) => void (x.urgentCare.exceptions[i].open = e.target.value))} />
                          <input type="time" className="input !w-auto" value={ex.close ?? ""} onChange={(e) => set((x) => void (x.urgentCare.exceptions[i].close = e.target.value))} />
                        </div>
                      ) : (
                        <span />
                      )}
                      <label className="flex items-center gap-1 text-[12px] text-muted" title="Avisar com antecedência de N dias">
                        aviso
                        <input type="number" min={0} max={30} className="input !w-16 !py-1" value={ex.noticeDaysBefore} onChange={(e) => set((x) => void (x.urgentCare.exceptions[i].noticeDaysBefore = Math.max(0, Math.min(30, Number(e.target.value) || 0))))} />
                        dias
                      </label>
                      <button className="icon-btn" onClick={() => set((x) => void x.urgentCare.exceptions.splice(i, 1))}>
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Section>
          <Section title="Consultas agendadas" description="Horário das consultas, diferente do Pronto Atendimento. Preencha somente com informação confirmada.">
            <HoursEditor rows={s.appointments.hours} onChange={(r) => set((x) => void (x.appointments.hours = r))} />
            <Field label="Observação" className="mt-3">
              <TextInput value={s.appointments.note} onChange={(e) => set((x) => void (x.appointments.note = e.target.value))} />
            </Field>
            <div className="mt-4 rounded-2xl bg-mist p-3 text-[13px]">
              <p className="label">Resumo do Pronto Atendimento</p>
              {s.urgentCare.hours.map((h, i) => (
                <p key={i}>
                  {h.label}: {formatHour(h.open)} às {formatHour(h.close)}
                </p>
              ))}
            </div>
          </Section>
        </div>
      )}

      {tab === "convenios" && (
        <Section title="Convênios" description="Lista exibida na peça de convênios. A presença na lista não garante cobertura de procedimentos específicos.">
          <div className="space-y-2">
            {s.insurers.map((ins, i) => {
              const m = media(ins.logoMediaId);
              return (
                <div key={ins.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-2">
                  <div className="flex h-12 w-28 items-center justify-center rounded-lg bg-white ring-1 ring-line">
                    {m ? <MediaThumb m={m} className="!bg-transparent h-10 w-24 [&_img]:object-contain" /> : <span className="text-[11px] text-muted">Sem logo</span>}
                  </div>
                  <TextInput className="!w-64" value={ins.name} onChange={(e) => set((x) => void (x.insurers[i].name = e.target.value))} />
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setPicker(() => (mm: Media) => {
                        set((x) => void (x.insurers[i].logoMediaId = mm.id));
                        setPicker(null);
                      })
                    }
                  >
                    {m ? "Trocar logo" : "Escolher logo"}
                  </button>
                  <Toggle checked={ins.active} onChange={(v) => set((x) => void (x.insurers[i].active = v))} label="Exibir" />
                  <div className="ml-auto flex">
                    <button className="icon-btn" disabled={i === 0} onClick={() => set((x) => void x.insurers.splice(i - 1, 0, x.insurers.splice(i, 1)[0]))}>
                      <ArrowUp size={15} />
                    </button>
                    <button className="icon-btn" disabled={i === s.insurers.length - 1} onClick={() => set((x) => void x.insurers.splice(i + 1, 0, x.insurers.splice(i, 1)[0]))}>
                      <ArrowDown size={15} />
                    </button>
                    <button className="icon-btn" onClick={() => set((x) => void x.insurers.splice(i, 1))}>
                      <X size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => set((x) => void x.insurers.push({ id: uniqueId("convenio", x.insurers.map((i) => i.id)), name: "Novo convênio", active: true }))}
            >
              <Plus size={14} /> Adicionar convênio
            </button>
          </div>
          <Field label="Chamada sobre cobertura (exibida na peça)" className="mt-4">
            <TextInput value={s.insurerNote} onChange={(e) => set((x) => void (x.insurerNote = e.target.value))} />
          </Field>
        </Section>
      )}

      {tab === "registro" && (
        <Section title="Registro médico e responsabilidade técnica" description="Resolução CFM nº 2.336/2023: anúncios de estabelecimentos médicos identificam o diretor técnico. Preencha somente com dados oficiais confirmados.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Registro do estabelecimento (CRM)" hint="Ex.: CRM-BA nº …">
              <TextInput value={s.medical.clinicRegistration} onChange={(e) => set((x) => void (x.medical.clinicRegistration = e.target.value))} />
            </Field>
            <Field label="Diretor técnico">
              <TextInput value={s.medical.technicalDirector} onChange={(e) => set((x) => void (x.medical.technicalDirector = e.target.value))} />
            </Field>
            <Field label="CRM do diretor técnico" hint="Ex.: CRM-BA 00000">
              <TextInput value={s.medical.technicalDirectorCrm} onChange={(e) => set((x) => void (x.medical.technicalDirectorCrm = e.target.value))} />
            </Field>
            <Field label="RQE">
              <TextInput value={s.medical.technicalDirectorRqe} onChange={(e) => set((x) => void (x.medical.technicalDirectorRqe = e.target.value))} />
            </Field>
            <div className="sm:col-span-2">
              <Toggle checked={s.medical.showOnPieces} onChange={(v) => set((x) => void (x.medical.showOnPieces = v))} label="Exibir a linha de responsabilidade técnica nas peças" hint="Aparece de forma discreta no encerramento e na chamada para agendamento." />
            </div>
          </div>
          <div className="mt-4 rounded-2xl bg-mist p-3 text-[13px]">
            <p className="label">Prévia da linha</p>
            <p>{medicalLine({ ...s, medical: { ...s.medical, showOnPieces: true } }) || <span className="text-muted">Nenhum dado preenchido.</span>}</p>
          </div>
          <p className="mt-3 text-[12.5px] text-muted">O sistema facilita a conformidade, mas não substitui a revisão da equipe responsável pela comunicação e pela direção técnica.</p>
        </Section>
      )}

      {tab === "reproducao" && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Section title="Padrões de reprodução">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Duração padrão das peças (s)">
                <TextInput type="number" min={3} max={120} value={s.playback.defaultDurationSec} onChange={(e) => set((x) => void (x.playback.defaultDurationSec = Math.max(3, Math.min(120, Number(e.target.value) || 8))))} />
              </Field>
              <Field label="Transição padrão">
                <Select value={s.playback.defaultTransition} onChange={(e) => set((x) => void (x.playback.defaultTransition = e.target.value as Settings["playback"]["defaultTransition"]))} options={Object.entries(TRANSITION_PRESETS).map(([v, t]) => ({ value: v, label: t.label }))} />
              </Field>
              <Field label="Intervalo de atualização padrão (s)" hint="Usado em novas telas.">
                <TextInput type="number" min={30} max={3600} value={s.playback.refreshIntervalSec} onChange={(e) => set((x) => void (x.playback.refreshIntervalSec = Math.max(30, Math.min(3600, Number(e.target.value) || 120))))} />
              </Field>
              <Field label="Fuso horário padrão">
                <Select value={s.playback.timezone} onChange={(e) => set((x) => void (x.playback.timezone = e.target.value))} options={["America/Bahia", "America/Sao_Paulo", "America/Recife", "America/Fortaleza"].map((t) => ({ value: t, label: t }))} />
              </Field>
            </div>
          </Section>
          <Section title="Tela de contingência" description="Exibida quando nenhuma peça pode ser reproduzida ou a tela está em manutenção.">
            <div className="grid gap-3">
              <Field label="Título">
                <TextInput value={s.contingency.title} onChange={(e) => set((x) => void (x.contingency.title = e.target.value))} />
              </Field>
              <Field label="Mensagem curta">
                <TextInput value={s.contingency.message} onChange={(e) => set((x) => void (x.contingency.message = e.target.value))} />
              </Field>
            </div>
          </Section>
        </div>
      )}

      {picker && <MediaPicker open onClose={() => setPicker(null)} onPick={picker} title="Escolher imagem" />}
    </div>
  );
}
