"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Copy, Eye, EyeOff, GripVertical, MonitorPlay, Pencil, Plus, Send, Star, Trash2 } from "lucide-react";
import type { Playlist } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Empty, Field, PageHeader, Pill, Section, Select, TextInput, useFeedback } from "@/components/admin/ui";
import { PieceThumb } from "@/components/admin/previews";
import { PiecePickerModal } from "@/components/admin/PiecePickerModal";
import { usePublishDialog } from "@/components/admin/AdminShell";
import { TRANSITION_PRESETS } from "@/components/player/Slide";
import { newPlaylist, playlistItem } from "@/lib/factories";
import { formatDuration } from "@/lib/engine/schedule";
import { APPROVAL_LABELS, APPROVAL_TONE } from "@/lib/templates-meta";
import { clone, cn, uid } from "@/lib/utils";

function ProgramacaoInner() {
  const { working, update } = useAdmin();
  const { toast, confirm } = useFeedback();
  const params = useSearchParams();
  const initialScreen = working.screens.find((s) => s.id === params.get("tela")) ?? working.screens[0];
  const [unitId, setUnitId] = useState(initialScreen?.unitId ?? working.units[0]?.id ?? "");
  const screensOfUnit = working.screens.filter((s) => s.unitId === unitId);
  const [screenId, setScreenId] = useState(initialScreen?.id ?? "");
  const screen = working.screens.find((s) => s.id === screenId);
  const playlist = working.playlists.find((p) => p.id === screen?.playlistId);
  const [picker, setPicker] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const publishDlg = usePublishDialog();

  const orientation = screen?.orientation ?? "horizontal";
  const pieces = useMemo(() => new Map(working.pieces.map((p) => [p.id, p])), [working.pieces]);
  const visible = playlist?.items.filter((i) => !i.hidden) ?? [];
  const total = visible.reduce((s, i) => s + (i.durationSec ?? pieces.get(i.pieceId)?.durationSec ?? 8), 0);
  const sharedWith = playlist ? working.screens.filter((s) => s.playlistId === playlist.id && s.id !== screen?.id) : [];

  const setPl = (fn: (p: Playlist) => void) =>
    update((d) => {
      const p = d.playlists.find((x) => x.id === playlist?.id);
      if (p) {
        fn(p);
        p.updatedAt = new Date().toISOString();
      }
    });

  const move = (from: number, to: number) => {
    if (from === to) return;
    setPl((p) => {
      const [it] = p.items.splice(from, 1);
      p.items.splice(to, 0, it);
    });
  };

  const createPlaylist = (duplicate: boolean) => {
    if (!screen) return;
    const pl = newPlaylist(working, duplicate && playlist ? `${playlist.name} (cópia)` : `Programação ${screen.name}`);
    if (duplicate && playlist) pl.items = clone(playlist.items).map((i) => ({ ...i, uid: uid("item") }));
    update((d) => {
      d.playlists.push(pl);
      const s = d.screens.find((x) => x.id === screen.id);
      if (s) s.playlistId = pl.id;
    });
    toast(duplicate ? "Cópia criada e atribuída a esta tela." : "Nova playlist criada para esta tela.");
  };

  if (!working.screens.length) {
    return <Empty title="Nenhuma tela cadastrada" text="Cadastre uma TV para montar a programação." action={<Link className="btn btn-primary" href="/admin/telas">Cadastrar tela</Link>} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programação"
        subtitle="Monte a sequência de reprodução de cada TV. Alterações ficam no rascunho até a publicação."
        actions={
          <>
            {screen && (
              <Link href={`/admin/previa?tela=${screen.id}`} className="btn btn-ghost">
                <MonitorPlay size={16} /> Pré-visualizar
              </Link>
            )}
            {screen && (
              <button className="btn btn-primary" onClick={() => publishDlg.open([screen.id, ...sharedWith.map((s) => s.id)])}>
                <Send size={16} /> Publicar esta tela
              </button>
            )}
          </>
        }
      />

      <Section>
        <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_1.4fr]">
          <Field label="Unidade">
            <Select
              value={unitId}
              onChange={(e) => {
                setUnitId(e.target.value);
                const first = working.screens.find((s) => s.unitId === e.target.value);
                if (first) setScreenId(first.id);
              }}
              options={working.units.map((u) => ({ value: u.id, label: u.name }))}
            />
          </Field>
          <Field label="TV">
            <Select
              value={screenId}
              onChange={(e) => setScreenId(e.target.value)}
              options={screensOfUnit.map((s) => ({ value: s.id, label: `${s.name} (${s.orientation === "horizontal" ? "16:9" : "9:16"})` }))}
            />
          </Field>
          <Field label="Playlist desta TV" hint={sharedWith.length ? `Compartilhada com: ${sharedWith.map((s) => s.name).join(", ")}` : "Usada somente por esta TV."}>
            <div className="flex gap-2">
              <Select
                value={screen?.playlistId ?? ""}
                onChange={(e) =>
                  update((d) => {
                    const s = d.screens.find((x) => x.id === screenId);
                    if (s) s.playlistId = e.target.value;
                  })
                }
                options={working.playlists.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => createPlaylist(true)}>
            <Copy size={14} /> Duplicar para programação exclusiva
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => createPlaylist(false)}>
            <Plus size={14} /> Nova playlist vazia
          </button>
          {playlist && (
            <button
              className="btn btn-danger btn-sm ml-auto"
              disabled={working.screens.some((s) => s.playlistId === playlist.id && s.id !== screenId) || working.playlists.length < 2}
              title="Disponível quando a playlist não é usada por outras telas"
              onClick={async () => {
                if (!(await confirm({ title: "Excluir playlist?", text: `“${playlist.name}” será removida. A tela passará a usar outra playlist.`, danger: true, confirmLabel: "Excluir" }))) return;
                update((d) => {
                  d.playlists = d.playlists.filter((p) => p.id !== playlist.id);
                  const s = d.screens.find((x) => x.id === screenId);
                  if (s) s.playlistId = d.playlists[0].id;
                });
              }}
            >
              <Trash2 size={14} /> Excluir playlist
            </button>
          )}
        </div>
      </Section>

      {playlist && (
        <Section
          title={playlist.name}
          description={`${visible.length} peças visíveis · ciclo de ${formatDuration(total)} · ${orientation === "horizontal" ? "TV horizontal 16:9" : "TV vertical 9:16"}`}
          actions={
            <button className="btn btn-primary btn-sm" onClick={() => setPicker(true)}>
              <Plus size={15} /> Adicionar peça
            </button>
          }
        >
          <Field label="Nome da playlist" className="mb-4 max-w-md">
            <TextInput value={playlist.name} onChange={(e) => setPl((p) => void (p.name = e.target.value))} />
          </Field>
          {playlist.items.length === 0 ? (
            <Empty title="Playlist vazia" text="Adicione peças para montar a sequência." />
          ) : (
            <div className={cn("grid gap-4", orientation === "horizontal" ? "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-6")}>
              {playlist.items.map((it, i) => {
                const p = pieces.get(it.pieceId);
                const missing = !p || p.archived;
                const noOrientation = p && !p.orientations.includes(orientation);
                return (
                  <div
                    key={it.uid}
                    draggable
                    onDragStart={(e) => {
                      setDragIdx(i);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setOverIdx(i);
                    }}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setOverIdx(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIdx !== null) move(dragIdx, i);
                      setDragIdx(null);
                      setOverIdx(null);
                    }}
                    className={cn(
                      "rounded-2xl border bg-white p-2.5 transition",
                      overIdx === i && dragIdx !== i ? "border-teal ring-2 ring-teal/30" : "border-line",
                      dragIdx === i && "opacity-40",
                      it.hidden && "opacity-60",
                    )}
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <GripVertical size={16} className="cursor-grab text-muted" />
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-pale px-1.5 text-[12px] font-bold text-teal-ink">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{p?.name ?? "Peça removida"}</span>
                    </div>
                    {p && !missing ? (
                      <PieceThumb piece={p} data={working} orientation={orientation} />
                    ) : (
                      <div className="flex aspect-video items-center justify-center rounded-lg bg-danger-soft text-[12px] text-danger">Peça indisponível</div>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {it.hidden && <Pill tone="neutral">Oculta</Pill>}
                      {it.priority === "alta" && <Pill tone="info">Prioridade alta</Pill>}
                      {noOrientation && <Pill tone="danger">Sem versão para esta TV</Pill>}
                      {p && p.approval.requiresApproval && p.approval.status !== "aprovado" && <Pill tone={APPROVAL_TONE[p.approval.status]}>{APPROVAL_LABELS[p.approval.status]}</Pill>}
                    </div>
                    <div className="mt-2 grid grid-cols-[80px_1fr] gap-2">
                      <label>
                        <span className="sr-only">Duração</span>
                        <div className="relative">
                          <input
                            type="number"
                            min={3}
                            max={300}
                            className="input pr-6 !py-1.5 text-[13px]"
                            value={it.durationSec ?? p?.durationSec ?? 8}
                            onChange={(e) => setPl((pl) => void (pl.items[i].durationSec = Math.max(3, Math.min(300, Number(e.target.value) || 8))))}
                            title="Duração (segundos)"
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-muted">s</span>
                        </div>
                      </label>
                      <select
                        className="input !py-1.5 text-[13px]"
                        value={it.transition ?? ""}
                        onChange={(e) => setPl((pl) => void (pl.items[i].transition = (e.target.value || undefined) as typeof it.transition))}
                        title="Transição"
                      >
                        <option value="">Transição da peça</option>
                        {Object.entries(TRANSITION_PRESETS).map(([k, t]) => (
                          <option key={k} value={k}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex">
                        <button className="icon-btn" title={it.hidden ? "Mostrar" : "Ocultar"} onClick={() => setPl((pl) => void (pl.items[i].hidden = !pl.items[i].hidden))}>
                          {it.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                        <button
                          className={cn("icon-btn", it.priority === "alta" && "text-teal")}
                          title="Prioridade alta (repete no meio do ciclo)"
                          onClick={() => setPl((pl) => void (pl.items[i].priority = pl.items[i].priority === "alta" ? "normal" : "alta"))}
                        >
                          <Star size={15} fill={it.priority === "alta" ? "currentColor" : "none"} />
                        </button>
                        <button className="icon-btn" title="Duplicar" onClick={() => setPl((pl) => void pl.items.splice(i + 1, 0, { ...clone(pl.items[i]), uid: uid("item") }))}>
                          <Copy size={15} />
                        </button>
                        {p && (
                          <Link className="icon-btn" title="Editar peça" href={`/admin/pecas/${p.id}`}>
                            <Pencil size={15} />
                          </Link>
                        )}
                      </div>
                      <button className="icon-btn hover:!text-danger" title="Remover da playlist" onClick={() => setPl((pl) => void pl.items.splice(i, 1))}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="mt-1 flex justify-between text-[11.5px] text-muted">
                      <button disabled={i === 0} className="disabled:opacity-30" onClick={() => move(i, i - 1)}>
                        ← Antes
                      </button>
                      <button disabled={i === playlist.items.length - 1} className="disabled:opacity-30" onClick={() => move(i, i + 1)}>
                        Depois →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-4 text-[12.5px] text-muted">
            Arraste os cartões para reordenar. Campanhas ativas entram automaticamente na sequência conforme o agendamento (veja Campanhas). Peças com prioridade alta são repetidas no meio do ciclo.
          </p>
        </Section>
      )}

      <PiecePickerModal
        open={picker}
        onClose={() => setPicker(false)}
        orientation={orientation}
        onPick={(id) => {
          setPl((p) => void p.items.push(playlistItem(id)));
          setPicker(false);
          toast("Peça adicionada ao final da sequência.");
        }}
      />
      {publishDlg.element}
    </div>
  );
}

export default function ProgramacaoPage() {
  return (
    <Suspense>
      <ProgramacaoInner />
    </Suspense>
  );
}
