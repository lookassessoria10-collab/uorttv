"use client";
import Link from "next/link";
import { useState } from "react";
import { CalendarClock, Copy, ExternalLink, Monitor, Plus, Trash2, X } from "lucide-react";
import type { Screen } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Field, Modal, PageHeader, Pill, Section, Select, TextArea, TextInput, Toggle, useFeedback } from "@/components/admin/ui";
import { newScreen } from "@/lib/factories";
import { WEEKDAY_LABELS } from "@/lib/time";
import { cn, slugify, uid } from "@/lib/utils";

export default function TelasPage() {
  const { working, update, published } = useAdmin();
  const { toast, confirm } = useFeedback();
  const [editing, setEditing] = useState<string | null>(null);
  const screen = working.screens.find((s) => s.id === editing);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const set = (fn: (s: Screen) => void) =>
    update((d) => {
      const s = d.screens.find((x) => x.id === editing);
      if (s) fn(s);
    });

  const slugTaken = screen ? working.screens.some((s) => s.id !== screen.id && s.slug === screen.slug) : false;
  const publishedSlugs = new Set(published?.data.screens.map((s) => s.slug));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telas"
        subtitle="Cada TV tem orientação, playlist e configurações de reprodução próprias. A mesma unidade pode ter várias TVs."
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              const s = newScreen(working);
              update((d) => void d.screens.push(s));
              setEditing(s.id);
            }}
          >
            <Plus size={16} /> Nova tela
          </button>
        }
      />

      <Section>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>TV</th>
                <th>Unidade</th>
                <th>Orientação</th>
                <th>Playlist</th>
                <th>Configuração</th>
                <th>Endereço público</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {working.screens.map((s) => {
                const pl = working.playlists.find((p) => p.id === s.playlistId);
                const url = `${origin}/tv/${s.slug}`;
                return (
                  <tr key={s.id} className="hover:bg-mist/60">
                    <td>
                      <button className="flex items-center gap-3 text-left" onClick={() => setEditing(s.id)}>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pale text-deep">
                          <Monitor size={17} className={s.orientation === "vertical" ? "rotate-90" : ""} />
                        </span>
                        <span>
                          <span className="block font-semibold">{s.name}</span>
                          <span className="text-[12px] text-muted">{s.location || "—"}</span>
                        </span>
                      </button>
                    </td>
                    <td>{working.units.find((u) => u.id === s.unitId)?.name ?? "—"}</td>
                    <td>
                      <Pill tone="neutral">
                        {s.orientation === "horizontal" ? "Horizontal 16:9" : "Vertical 9:16"} · {s.resolution.width}×{s.resolution.height}
                      </Pill>
                    </td>
                    <td>
                      <Link className="text-teal-ink hover:underline" href={`/admin/programacao?tela=${s.id}`}>
                        {pl?.name ?? "—"}
                      </Link>
                      {s.scheduleRules.length > 0 && <span className="ml-1 text-[12px] text-muted">+{s.scheduleRules.length} regra(s)</span>}
                    </td>
                    <td>
                      <Pill tone={s.status === "ativa" ? "ok" : s.status === "manutencao" ? "warn" : "neutral"} dot>
                        {s.status === "ativa" ? "Ativa" : s.status === "manutencao" ? "Manutenção" : "Inativa"}
                      </Pill>
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <code className="rounded bg-mist px-2 py-1 text-[12px]">/tv/{s.slug}</code>
                        <button
                          className="icon-btn"
                          title="Copiar endereço"
                          onClick={() => {
                            navigator.clipboard?.writeText(url);
                            toast("Endereço copiado.");
                          }}
                        >
                          <Copy size={14} />
                        </button>
                        <a className="icon-btn" title="Abrir player" href={`/tv/${s.slug}`} target="_blank" rel="noreferrer">
                          <ExternalLink size={14} />
                        </a>
                      </div>
                      {!publishedSlugs.has(s.slug) && <p className="text-[11.5px] text-warn">Disponível após publicar</p>}
                    </td>
                    <td className="text-right">
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditing(s.id)}>
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] text-muted">
          “Configuração” indica como a tela está cadastrada. A UORT TV não verifica se o aparelho está ligado ou conectado à internet.
        </p>
      </Section>

      <Modal
        open={Boolean(screen)}
        onClose={() => setEditing(null)}
        title={screen?.name ?? ""}
        wide
        footer={
          screen && (
            <>
              <button
                className="btn btn-danger mr-auto"
                onClick={async () => {
                  if (!(await confirm({ title: "Excluir tela?", text: `“${screen.name}” será removida do rascunho. Na publicação, marque a remoção para tirá-la do ar.`, danger: true, confirmLabel: "Excluir" }))) return;
                  update((d) => void (d.screens = d.screens.filter((s) => s.id !== screen.id)));
                  setEditing(null);
                }}
              >
                <Trash2 size={15} /> Excluir
              </button>
              <button className="btn btn-primary" disabled={slugTaken} onClick={() => setEditing(null)}>
                Concluir
              </button>
            </>
          )
        }
      >
        {screen && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nome">
                <TextInput value={screen.name} onChange={(e) => set((s) => void (s.name = e.target.value))} />
              </Field>
              <Field label="Identificador na URL" hint={slugTaken ? "Já usado por outra tela." : `Endereço: /tv/${screen.slug}`}>
                <TextInput value={screen.slug} className={slugTaken ? "!border-danger" : ""} onChange={(e) => set((s) => void (s.slug = slugify(e.target.value)))} />
              </Field>
              <Field label="Unidade">
                <Select value={screen.unitId} onChange={(e) => set((s) => void (s.unitId = e.target.value))} options={working.units.map((u) => ({ value: u.id, label: u.name }))} />
              </Field>
              <Field label="Local da instalação">
                <TextInput value={screen.location} onChange={(e) => set((s) => void (s.location = e.target.value))} placeholder="Ex.: recepção, corredor, painel externo" />
              </Field>
              <Field label="Orientação" hint="Define qual composição dos templates será usada.">
                <Select
                  value={screen.orientation}
                  onChange={(e) =>
                    set((s) => {
                      s.orientation = e.target.value as Screen["orientation"];
                      s.resolution = s.orientation === "horizontal" ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 };
                    })
                  }
                  options={[
                    { value: "horizontal", label: "Horizontal · 1920 × 1080 (16:9)" },
                    { value: "vertical", label: "Vertical · 1080 × 1920 (9:16)" },
                  ]}
                />
              </Field>
              <Field label="Playlist padrão">
                <Select value={screen.playlistId} onChange={(e) => set((s) => void (s.playlistId = e.target.value))} options={working.playlists.map((p) => ({ value: p.id, label: p.name }))} />
              </Field>
              <Field label="Situação">
                <Select
                  value={screen.status}
                  onChange={(e) => set((s) => void (s.status = e.target.value as Screen["status"]))}
                  options={[
                    { value: "ativa", label: "Ativa" },
                    { value: "manutencao", label: "Manutenção (exibe a tela institucional)" },
                    { value: "inativa", label: "Inativa (exibe a tela institucional)" },
                  ]}
                />
              </Field>
              <Field label="Verificar nova programação a cada (segundos)">
                <TextInput type="number" min={30} max={3600} value={screen.refreshIntervalSec} onChange={(e) => set((s) => void (s.refreshIntervalSec = Math.max(30, Math.min(3600, Number(e.target.value) || 120))))} />
              </Field>
            </div>

            <div className="rounded-2xl border border-line p-4">
              <p className="mb-2 font-display text-[15px] font-semibold">Reprodução</p>
              <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                <Toggle checked={screen.playback.showQr} onChange={(v) => set((s) => void (s.playback.showQr = v))} label="Exibir QR Codes" hint="Desative quando a distância não permite a leitura." />
                <Toggle checked={screen.playback.showProgress} onChange={(v) => set((s) => void (s.playback.showProgress = v))} label="Barra de progresso discreta" />
                <Field label="Margem de segurança (overscan, %)">
                  <TextInput type="number" min={0} max={10} step={0.5} value={screen.playback.safeAreaPct} onChange={(e) => set((s) => void (s.playback.safeAreaPct = Math.max(0, Math.min(10, Number(e.target.value) || 0))))} />
                </Field>
                <Field label="Recarregar uma vez por dia às (hora)" hint="-1 desativa. Só recarrega se houver conexão.">
                  <TextInput type="number" min={-1} max={23} value={screen.playback.dailyReloadHour} onChange={(e) => set((s) => void (s.playback.dailyReloadHour = Math.max(-1, Math.min(23, Number(e.target.value)))))} />
                </Field>
                <Field label="Ajuste à tela">
                  <Select
                    value={screen.playback.fit}
                    onChange={(e) => set((s) => void (s.playback.fit = e.target.value as Screen["playback"]["fit"]))}
                    options={[
                      { value: "contain", label: "Preservar proporção (faixas na cor da marca)" },
                      { value: "cover", label: "Preencher (pode cortar bordas)" },
                    ]}
                  />
                </Field>
                <Field label="Rotação aplicada pelo player" hint="Para TVs em pé cujo sistema não gira a imagem.">
                  <Select
                    value={String(screen.playback.rotation)}
                    onChange={(e) => set((s) => void (s.playback.rotation = Number(e.target.value) as 0 | 90 | 270))}
                    options={[
                      { value: "0", label: "Sem rotação" },
                      { value: "90", label: "90° (sentido horário)" },
                      { value: "270", label: "270° (anti-horário)" },
                    ]}
                  />
                </Field>
              </div>
            </div>

            <div className="rounded-2xl border border-line p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="flex items-center gap-2 font-display text-[15px] font-semibold">
                  <CalendarClock size={16} /> Programação específica por horário
                </p>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    set((s) =>
                      void s.scheduleRules.push({ id: uid("regra"), label: "", weekdays: [1, 2, 3, 4, 5], start: "07:00", end: "12:00", playlistId: working.playlists[0]?.id ?? "" }),
                    )
                  }
                >
                  <Plus size={14} /> Regra
                </button>
              </div>
              <p className="mb-3 text-[12.5px] text-muted">Fora das regras, a TV usa a playlist padrão. A primeira regra que coincidir com o dia e o horário vale.</p>
              <div className="space-y-2">
                {screen.scheduleRules.map((r, i) => (
                  <div key={r.id} className="grid gap-2 rounded-xl bg-mist p-3 md:grid-cols-[1fr_auto_auto_1.2fr_auto]">
                    <div className="flex flex-wrap gap-1">
                      {WEEKDAY_LABELS.map((w, d) => (
                        <button
                          key={d}
                          onClick={() =>
                            set((s) => {
                              const rule = s.scheduleRules[i];
                              rule.weekdays = rule.weekdays.includes(d) ? rule.weekdays.filter((x) => x !== d) : [...rule.weekdays, d].sort();
                              if (!rule.weekdays.length) rule.weekdays = [d];
                            })
                          }
                          className={cn("rounded-lg px-2 py-1 text-[12px] font-semibold", r.weekdays.includes(d) ? "bg-deep text-white" : "bg-white text-muted ring-1 ring-line")}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                    <input type="time" className="input !w-auto" value={r.start} onChange={(e) => set((s) => void (s.scheduleRules[i].start = e.target.value))} />
                    <input type="time" className="input !w-auto" value={r.end} onChange={(e) => set((s) => void (s.scheduleRules[i].end = e.target.value))} />
                    <Select value={r.playlistId} onChange={(e) => set((s) => void (s.scheduleRules[i].playlistId = e.target.value))} options={working.playlists.map((p) => ({ value: p.id, label: p.name }))} />
                    <button className="icon-btn" onClick={() => set((s) => void s.scheduleRules.splice(i, 1))} aria-label="Remover regra">
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <Field label="Observações">
              <TextArea rows={2} value={screen.notes} onChange={(e) => set((s) => void (s.notes = e.target.value))} />
            </Field>
            <div className="rounded-2xl bg-pale p-4 text-[13px] text-ink">
              <p className="font-semibold">Como abrir na TV</p>
              <p className="mt-1">
                No navegador da TV (ou do computador/stick ligado a ela), abra <code className="rounded bg-white px-1.5">{origin}/tv/{screen.slug}</code> e coloque em tela cheia (toque ou tecla na
                primeira vez). Veja o README para o modo quiosque.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
