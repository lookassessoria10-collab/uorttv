"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Archive, Copy, ImagePlus, ListPlus, MonitorPlay, Plus, RefreshCw, Trash2, X } from "lucide-react";
import type { Focal, Media, MediaSlot, Orientation, Piece, TemplateId } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Empty, Field, Modal, Pill, Section, Select, TextArea, TextInput, Toggle, useFeedback } from "@/components/admin/ui";
import { MediaPicker, MediaThumb } from "@/components/admin/media";
import { PiecePlayer } from "@/components/admin/previews";
import { TRANSITION_PRESETS } from "@/components/player/Slide";
import { APPROVAL_LABELS, CATEGORY_LABELS, TEMPLATE_BY_ID, TEMPLATE_META, THEME_LABELS, type ContentField } from "@/lib/templates-meta";
import { pieceCategorySchema } from "@/lib/schema";
import { newPiece, playlistItem } from "@/lib/factories";
import { adminMediaUrl } from "@/lib/media-url";
import { clone, cn, uniqueId } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Escolha do template (nova peça)                                     */
/* ------------------------------------------------------------------ */

function TemplateChooser() {
  const { working, update, user } = useAdmin();
  const router = useRouter();
  const create = (t: TemplateId) => {
    const p = newPiece(t, working, user);
    update((d) => {
      d.pieces.push(p);
    });
    router.replace(`/admin/pecas/${p.id}`);
  };
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/pecas" className="icon-btn" aria-label="Voltar">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="font-display text-[26px] font-semibold">Nova peça</h1>
          <p className="text-[14px] text-muted">Escolha o tipo de conteúdo. Cada template tem composições próprias para 16:9 e 9:16.</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {TEMPLATE_META.map((t) => (
          <button key={t.id} onClick={() => create(t.id)} className="card p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
            <p className="font-display text-[17px] font-semibold">{t.label}</p>
            <p className="mt-1 text-[13.5px] text-muted">{t.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {t.variants.length > 1 && <Pill tone="info">{t.variants.length} layouts</Pill>}
              {t.requiresApproval && <Pill tone="warn">Exige aprovação</Pill>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Enquadramento                                                       */
/* ------------------------------------------------------------------ */

function FocalPicker({ media, focal, zoom, onChange }: { media: Media; focal: Focal; zoom: number; onChange: (f: Focal, z: number) => void }) {
  return (
    <div className="space-y-2">
      <div
        className="relative cursor-crosshair overflow-hidden rounded-xl bg-petrol"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          onChange({ x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) }, zoom);
        }}
      >
        <img src={adminMediaUrl(media)} alt="" className="block max-h-56 w-full object-contain" draggable={false} />
        <span
          className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_rgba(0,0,0,.4)]"
          style={{ left: `${focal.x}%`, top: `${focal.y}%` }}
        />
      </div>
      <div className="flex items-center gap-3">
        <span className="text-[12px] text-muted">Zoom</span>
        <input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={(e) => onChange(focal, Number(e.target.value))} className="flex-1 accent-[#0C5E6B]" />
        <span className="w-10 text-right text-[12px] tabular-nums">{zoom.toFixed(2)}×</span>
      </div>
      <p className="text-[12px] text-muted">Clique na foto para definir o ponto que deve ficar sempre visível.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

type SlotKey = "primary" | "secondary";

export default function PieceEditorPage() {
  const { id } = useParams<{ id: string }>();
  if (id === "nova") return <TemplateChooser />;
  return <PieceEditor id={id} />;
}

function PieceEditor({ id }: { id: string }) {
  const { working, update, user } = useAdmin();
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const piece = working.pieces.find((p) => p.id === id);
  const [view, setView] = useState<"ambos" | Orientation>("ambos");
  const [replay, setReplay] = useState(0);
  const [cropO, setCropO] = useState<Orientation>("horizontal");
  const [picker, setPicker] = useState<null | { kind: "image" | "video"; onPick: (m: Media) => void; selected?: string; title?: string }>(null);
  const [addToPl, setAddToPl] = useState(false);

  // Repetição automática da animação na prévia após edições (com atraso para não reiniciar a cada tecla).
  const [debounced, setDebounced] = useState(piece);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(piece), 350);
    return () => clearTimeout(t);
  }, [piece]);

  if (!piece) {
    return <Empty title="Peça não encontrada" text="Ela pode ter sido removida." action={<Link className="btn btn-primary" href="/admin/pecas">Voltar às peças</Link>} />;
  }
  const meta = TEMPLATE_BY_ID[piece.template];
  const has = (f: ContentField) => meta.fields.includes(f);
  const label = (f: ContentField | "primary" | "gallery" | "art" | "video", fallback: string) => meta.labels?.[f] ?? fallback;

  const set = (fn: (p: Piece) => void) =>
    update((d) => {
      const p = d.pieces.find((x) => x.id === id);
      if (p) {
        fn(p);
        p.updatedAt = new Date().toISOString();
      }
    });
  const setContent = <K extends keyof Piece["content"]>(k: K, v: Piece["content"][K]) => set((p) => void (p.content[k] = v));

  const mediaById = new Map(working.media.map((m) => [m.id, m]));
  const slotMedia = (slot: MediaSlot, o?: Orientation) => mediaById.get((o && slot[o]?.mediaId) || slot.mediaId || "");

  const usedIn = working.playlists.filter((pl) => pl.items.some((i) => i.pieceId === id));
  const inCampaigns = working.campaigns.filter((c) => c.pieceIds.includes(id));

  const duplicate = () => {
    const newId = uniqueId(`${piece.id}-copia`, working.pieces.map((p) => p.id));
    update((d) => {
      const c = clone(piece);
      c.id = newId;
      c.name = `${piece.name} (cópia)`;
      c.approval = { ...c.approval, status: "rascunho", reviewedBy: "", approvedAt: "" };
      d.pieces.push(c);
    });
    router.push(`/admin/pecas/${newId}`);
  };

  const remove = async () => {
    if (usedIn.length || inCampaigns.length) {
      if (!(await confirm({ title: "Arquivar peça?", text: "Ela está na programação ou em campanhas e deixará de ser exibida após a próxima publicação.", confirmLabel: "Arquivar" }))) return;
      set((p) => void (p.archived = !p.archived));
      toast(piece.archived ? "Peça restaurada." : "Peça arquivada.");
      return;
    }
    if (!(await confirm({ title: "Excluir peça?", text: "A peça será removida do rascunho. Ela não está em nenhuma programação.", confirmLabel: "Excluir", danger: true }))) return;
    update((d) => {
      d.pieces = d.pieces.filter((p) => p.id !== id);
    });
    router.push("/admin/pecas");
  };

  const pickFor = (kind: "image" | "video", selected: string | undefined, onPick: (m: Media) => void, title?: string) => setPicker({ kind, selected, onPick, title });

  const slotEditor = (key: SlotKey, title: string) => {
    const slot = piece.media[key];
    const base = slotMedia(slot);
    const oMedia = slotMedia(slot, cropO);
    const override = slot[cropO];
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          {base ? <MediaThumb m={base} className="h-16 w-24 shrink-0" /> : <div className="flex h-16 w-24 items-center justify-center rounded-xl bg-mist text-muted ring-1 ring-line"><ImagePlus size={18} /></div>}
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold">{title}</p>
            <p className="truncate text-[12.5px] text-muted">{base ? base.name : "Nenhuma imagem"}</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() =>
              pickFor("image", slot.mediaId, (m) => {
                set((p) => void (p.media[key].mediaId = m.id));
                setPicker(null);
              })
            }
          >
            {base ? "Trocar" : "Escolher"}
          </button>
          {base && (
            <button className="icon-btn" aria-label="Remover imagem" onClick={() => set((p) => void (p.media[key] = { focal: { x: 50, y: 50 }, zoom: 1 }))}>
              <X size={16} />
            </button>
          )}
        </div>
        {base && (
          <div className="rounded-2xl border border-line p-3">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-[12.5px] font-semibold text-muted">Enquadramento na TV</span>
              <div className="ml-auto flex rounded-full bg-mist p-0.5 ring-1 ring-line">
                {(["horizontal", "vertical"] as const).map((o) => (
                  <button key={o} onClick={() => setCropO(o)} className={cn("rounded-full px-3 py-1 text-[12.5px] font-semibold", cropO === o ? "bg-white shadow text-ink" : "text-muted")}>
                    {o === "horizontal" ? "16:9" : "9:16"}
                  </button>
                ))}
              </div>
            </div>
            {oMedia && (
              <FocalPicker
                media={oMedia}
                focal={override?.focal ?? slot.focal}
                zoom={override?.zoom ?? slot.zoom}
                onChange={(f, z) =>
                  set((p) => {
                    p.media[key][cropO] = { ...(p.media[key][cropO] ?? {}), focal: f, zoom: z };
                  })
                }
              />
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  pickFor(
                    "image",
                    override?.mediaId,
                    (m) => {
                      set((p) => void (p.media[key][cropO] = { ...(p.media[key][cropO] ?? {}), mediaId: m.id }));
                      setPicker(null);
                    },
                    `Foto exclusiva para a TV ${cropO === "horizontal" ? "horizontal" : "vertical"}`,
                  )
                }
              >
                Usar outra foto só no {cropO === "horizontal" ? "16:9" : "9:16"}
              </button>
              {override && (
                <button className="btn btn-ghost btn-sm" onClick={() => set((p) => void delete p.media[key][cropO])}>
                  Restaurar padrão
                </button>
              )}
            </div>
            {override?.mediaId && <p className="mt-2 text-[12px] text-teal-ink">Foto exclusiva nesta orientação: {mediaById.get(override.mediaId)?.name}</p>}
          </div>
        )}
      </div>
    );
  };

  const variantOptions = meta.variants.map((v) => ({ value: v.id, label: v.label }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/pecas" className="icon-btn" aria-label="Voltar">
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[24px] font-semibold">{piece.name}</h1>
          <p className="text-[13.5px] text-muted">
            {meta.label} · {usedIn.length ? `em ${usedIn.map((p) => p.name).join(", ")}` : "fora da programação"}
            {inCampaigns.length > 0 && ` · campanha: ${inCampaigns.map((c) => c.name).join(", ")}`}
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setAddToPl(true)}>
          <ListPlus size={15} /> Adicionar à programação
        </button>
        <button className="btn btn-ghost btn-sm" onClick={duplicate}>
          <Copy size={15} /> Duplicar
        </button>
        <button className="btn btn-danger btn-sm" onClick={remove}>
          {usedIn.length || inCampaigns.length ? <Archive size={15} /> : <Trash2 size={15} />} {piece.archived ? "Restaurar" : usedIn.length || inCampaigns.length ? "Arquivar" : "Excluir"}
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Formulário */}
        <div className="space-y-5">
          <Section title="Identificação">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nome interno" className="sm:col-span-2">
                <TextInput value={piece.name} onChange={(e) => set((p) => void (p.name = e.target.value))} />
              </Field>
              <Field label="Categoria">
                <Select
                  value={piece.category}
                  onChange={(e) => set((p) => void (p.category = e.target.value as Piece["category"]))}
                  options={pieceCategorySchema.options.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
                />
              </Field>
              <Field label="Template">
                <Select
                  value={piece.template}
                  onChange={(e) =>
                    set((p) => {
                      const t = e.target.value as TemplateId;
                      p.template = t;
                      p.variant = TEMPLATE_BY_ID[t].variants[0].id;
                    })
                  }
                  options={TEMPLATE_META.map((t) => ({ value: t.id, label: t.label }))}
                />
              </Field>
              {variantOptions.length > 1 && (
                <Field label="Variação de layout">
                  <Select value={piece.variant} onChange={(e) => set((p) => void (p.variant = e.target.value))} options={variantOptions} />
                </Field>
              )}
              <Field label="Orientações disponíveis">
                <div className="flex gap-4 pt-2">
                  {(["horizontal", "vertical"] as const).map((o) => (
                    <label key={o} className="flex items-center gap-2 text-[14px]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#0C5E6B]"
                        checked={piece.orientations.includes(o)}
                        onChange={(e) =>
                          set((p) => {
                            const next = e.target.checked ? [...new Set([...p.orientations, o])] : p.orientations.filter((x) => x !== o);
                            if (next.length) p.orientations = next;
                          })
                        }
                      />
                      {o === "horizontal" ? "Horizontal 16:9" : "Vertical 9:16"}
                    </label>
                  ))}
                </div>
              </Field>
            </div>
          </Section>

          {meta.fields.length > 0 && (
            <Section title="Conteúdo" description="Textos curtos funcionam melhor a distância. A prévia atualiza enquanto você digita.">
              <div className="grid gap-3">
                {has("eyebrow") && (
                  <Field label={label("eyebrow", "Chamada superior")}>
                    <TextInput maxLength={80} value={piece.content.eyebrow} onChange={(e) => setContent("eyebrow", e.target.value)} />
                  </Field>
                )}
                {has("dateLabel") && (
                  <Field label="Data ou período em destaque">
                    <TextInput maxLength={80} value={piece.content.dateLabel} onChange={(e) => setContent("dateLabel", e.target.value)} placeholder="Ex.: 16 de outubro" />
                  </Field>
                )}
                {has("highlight") && piece.template === "especialidade" && (
                  <Field label={label("highlight", "Destaque")}>
                    <TextInput maxLength={80} value={piece.content.highlight} onChange={(e) => setContent("highlight", e.target.value)} />
                  </Field>
                )}
                {has("title") && (
                  <Field label={label("title", "Título")} hint={`${piece.content.title.length}/160`}>
                    <TextArea rows={2} maxLength={160} value={piece.content.title} onChange={(e) => setContent("title", e.target.value)} />
                  </Field>
                )}
                {has("highlight") && piece.template !== "especialidade" && (
                  <Field label={label("highlight", "Trecho do título em destaque")} hint="Copie exatamente um trecho do título para destacá-lo em cor.">
                    <TextInput maxLength={80} value={piece.content.highlight} onChange={(e) => setContent("highlight", e.target.value)} />
                  </Field>
                )}
                {has("subtitle") && (
                  <Field label={label("subtitle", "Subtítulo")}>
                    <TextArea rows={2} maxLength={240} value={piece.content.subtitle} onChange={(e) => setContent("subtitle", e.target.value)} />
                  </Field>
                )}
                {has("body") && (
                  <Field label={label("body", "Texto complementar")} hint={`${piece.content.body.length}/400`}>
                    <TextArea rows={3} maxLength={400} value={piece.content.body} onChange={(e) => setContent("body", e.target.value)} />
                  </Field>
                )}
                {has("items") && (
                  <div>
                    <span className="label">{label("items", "Itens")}</span>
                    {meta.itemsHint && <p className="-mt-1 mb-2 text-[12px] text-muted">{meta.itemsHint}</p>}
                    <div className="space-y-2">
                      {piece.content.items.map((it, i) => (
                        <div key={i} className="flex items-start gap-2 rounded-xl border border-line p-2">
                          <span className="mt-2 w-5 text-center text-[12px] font-semibold text-muted">{i + 1}</span>
                          <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_1.4fr]">
                            <TextInput placeholder="Título" maxLength={80} value={it.title} onChange={(e) => set((p) => void (p.content.items[i].title = e.target.value))} />
                            <TextInput placeholder="Texto (opcional)" maxLength={200} value={it.text} onChange={(e) => set((p) => void (p.content.items[i].text = e.target.value))} />
                          </div>
                          <div className="flex">
                            <button className="icon-btn" disabled={i === 0} onClick={() => set((p) => void p.content.items.splice(i - 1, 0, p.content.items.splice(i, 1)[0]))} aria-label="Subir">
                              <ArrowUp size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              disabled={i === piece.content.items.length - 1}
                              onClick={() => set((p) => void p.content.items.splice(i + 1, 0, p.content.items.splice(i, 1)[0]))}
                              aria-label="Descer"
                            >
                              <ArrowDown size={15} />
                            </button>
                            <button className="icon-btn" onClick={() => set((p) => void p.content.items.splice(i, 1))} aria-label="Remover">
                              <X size={15} />
                            </button>
                          </div>
                        </div>
                      ))}
                      {piece.content.items.length < (meta.itemsMax ?? 6) && (
                        <button className="btn btn-ghost btn-sm" onClick={() => set((p) => void p.content.items.push({ title: "", text: "" }))}>
                          <Plus size={15} /> Adicionar item
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {has("disclaimer") && (
                  <Field label={label("disclaimer", "Aviso / observação")}>
                    <TextInput maxLength={240} value={piece.content.disclaimer} onChange={(e) => setContent("disclaimer", e.target.value)} />
                  </Field>
                )}
                {has("footer") && (
                  <Field label={label("footer", "Rodapé")}>
                    <TextInput maxLength={200} value={piece.content.footer} onChange={(e) => setContent("footer", e.target.value)} />
                  </Field>
                )}
                {has("perPage") && (
                  <Field label="Convênios por página" hint="Os convênios vêm de Configurações > Convênios.">
                    <TextInput type="number" min={2} max={16} value={piece.content.perPage ?? 8} onChange={(e) => setContent("perPage", Math.max(2, Math.min(16, Number(e.target.value) || 8)))} />
                  </Field>
                )}
                <div className="grid gap-1 sm:grid-cols-2">
                  {has("showLogo") && <Toggle checked={piece.content.showLogo} onChange={(v) => setContent("showLogo", v)} label="Exibir logotipo" />}
                  {has("showHours") && <Toggle checked={piece.content.showHours} onChange={(v) => setContent("showHours", v)} label="Exibir horários do Pronto Atendimento" hint="Vêm das Configurações." />}
                  {has("showContact") && <Toggle checked={piece.content.showContact} onChange={(v) => setContent("showContact", v)} label="Exibir telefone institucional" hint="Atualiza sozinho quando o telefone muda." />}
                </div>
                {has("qr") && (
                  <div className="rounded-2xl border border-line p-3">
                    <Toggle checked={piece.content.qr.enabled} onChange={(v) => set((p) => void (p.content.qr.enabled = v))} label="QR Code" hint="Desativado automaticamente nas telas configuradas sem QR Code." />
                    {piece.content.qr.enabled && (
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        <Field label="Destino">
                          <Select
                            value={piece.content.qr.target}
                            onChange={(e) => set((p) => void (p.content.qr.target = e.target.value as Piece["content"]["qr"]["target"]))}
                            options={[
                              { value: "whatsapp", label: "WhatsApp (Configurações)" },
                              { value: "site", label: "Site oficial (Configurações)" },
                              { value: "agendamento", label: "Página de agendamento (Configurações)" },
                              { value: "custom", label: "Outro link" },
                            ]}
                          />
                        </Field>
                        {piece.content.qr.target === "custom" && (
                          <Field label="Link (https://…)">
                            <TextInput value={piece.content.qr.url ?? ""} onChange={(e) => set((p) => void (p.content.qr.url = e.target.value))} />
                          </Field>
                        )}
                        <Field label="Texto abaixo do QR Code" className="sm:col-span-2">
                          <TextInput maxLength={120} value={piece.content.qr.label} onChange={(e) => set((p) => void (p.content.qr.label = e.target.value))} />
                        </Field>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Section>
          )}

          {meta.media.length > 0 && (
            <Section title="Imagens e mídia" description="Ajuste o enquadramento de cada orientação ou use uma foto diferente só no 16:9 ou só no 9:16.">
              <div className="space-y-5">
                {meta.media.includes("primary") && slotEditor("primary", label("primary", "Imagem principal"))}
                {meta.media.includes("secondary") && slotEditor("secondary", "Imagem secundária")}
                {meta.media.includes("gallery") && (
                  <div>
                    <span className="label">{label("gallery", "Fotografias")}</span>
                    <div className="flex flex-wrap gap-3">
                      {piece.media.gallery.map((g, i) => {
                        const m = slotMedia(g);
                        return (
                          <div key={i} className="w-32">
                            {m ? <MediaThumb m={m} className="aspect-[4/3] w-full" /> : <div className="aspect-[4/3] rounded-xl bg-mist" />}
                            <div className="mt-1 flex items-center justify-between">
                              <span className="text-[12px] text-muted">{i + 1}</span>
                              <div className="flex">
                                <button className="icon-btn" disabled={i === 0} onClick={() => set((p) => void p.media.gallery.splice(i - 1, 0, p.media.gallery.splice(i, 1)[0]))} aria-label="Mover para a esquerda">
                                  <ArrowUp size={14} className="-rotate-90" />
                                </button>
                                <button className="icon-btn" onClick={() => set((p) => void p.media.gallery.splice(i, 1))} aria-label="Remover">
                                  <X size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {piece.media.gallery.length < 6 && (
                        <button
                          className="flex aspect-[4/3] w-32 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line-strong/60 text-[12px] text-muted hover:bg-mist"
                          onClick={() =>
                            pickFor("image", undefined, (m) => {
                              set((p) => void p.media.gallery.push({ mediaId: m.id, focal: { x: 50, y: 50 }, zoom: 1 }));
                              setPicker(null);
                            })
                          }
                        >
                          <Plus size={18} /> Adicionar
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {meta.media.includes("art") && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(["artHorizontalId", "artVerticalId"] as const).map((k) => {
                      const m = mediaById.get(piece.media[k] ?? "");
                      return (
                        <div key={k} className="rounded-2xl border border-line p-3">
                          <p className="mb-2 text-[13px] font-semibold">{k === "artHorizontalId" ? "Arte horizontal (1920 × 1080)" : "Arte vertical (1080 × 1920)"}</p>
                          {m ? <img src={adminMediaUrl(m)} alt="" className="checker max-h-40 w-full rounded-xl object-contain" /> : <div className="flex h-28 items-center justify-center rounded-xl bg-mist text-[12.5px] text-muted">Sem arquivo</div>}
                          <div className="mt-2 flex gap-2">
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() =>
                                pickFor("image", piece.media[k], (mm) => {
                                  set((p) => void (p.media[k] = mm.id));
                                  setPicker(null);
                                })
                              }
                            >
                              {m ? "Trocar" : "Escolher"}
                            </button>
                            {m && (
                              <button className="btn btn-ghost btn-sm" onClick={() => set((p) => void delete p.media[k])}>
                                Remover
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <p className="text-[12.5px] text-muted sm:col-span-2">
                      A arte nunca é cortada ou esticada. Se só existir uma versão, a outra orientação usa uma composição de adaptação com a arte inteira sobre o fundo da marca.
                    </p>
                  </div>
                )}
                {meta.media.includes("video") && (
                  <div className="space-y-3">
                    {(() => {
                      const v = mediaById.get(piece.media.videoId ?? "");
                      const poster = v?.posterId ? mediaById.get(v.posterId) : undefined;
                      return (
                        <>
                          <div className="flex items-center gap-3">
                            {v ? <MediaThumb m={v} className="h-16 w-24" /> : <div className="h-16 w-24 rounded-xl bg-mist" />}
                            <div className="flex-1">
                              <p className="text-[13px] font-semibold">{v?.name ?? "Nenhum vídeo"}</p>
                              {v?.durationSec && <p className="text-[12px] text-muted">{v.durationSec} s · {v.width}×{v.height}</p>}
                            </div>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() =>
                                pickFor("video", piece.media.videoId, (m) => {
                                  set((p) => void (p.media.videoId = m.id));
                                  setPicker(null);
                                })
                              }
                            >
                              {v ? "Trocar" : "Escolher vídeo"}
                            </button>
                          </div>
                          {v && (
                            <div className="flex items-center gap-3 rounded-2xl border border-line p-3">
                              {poster ? <MediaThumb m={poster} className="h-12 w-20" /> : <div className="h-12 w-20 rounded-lg bg-mist" />}
                              <p className="flex-1 text-[12.5px] text-muted">Imagem substituta exibida se o vídeo não puder ser reproduzido na TV.</p>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() =>
                                  pickFor("image", v.posterId, (m) => {
                                    update((d) => {
                                      const vm = d.media.find((x) => x.id === v.id);
                                      if (vm) vm.posterId = m.id;
                                    });
                                    setPicker(null);
                                  })
                                }
                              >
                                {poster ? "Trocar" : "Definir"}
                              </button>
                            </div>
                          )}
                          <Toggle checked={piece.media.useVideoDuration} onChange={(val) => set((p) => void (p.media.useVideoDuration = val))} label="Usar a duração do vídeo" />
                          <p className="text-[12px] text-muted">Os vídeos são sempre reproduzidos sem áudio.</p>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            </Section>
          )}

          <Section title="Visual e exibição">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Fundo (tema)">
                <Select value={piece.theme} onChange={(e) => set((p) => void (p.theme = e.target.value as Piece["theme"]))} options={Object.entries(THEME_LABELS).map(([value, l]) => ({ value, label: l }))} />
              </Field>
              <Field label="Cor de destaque" hint="Opcional. Padrão: cor da marca.">
                <div className="flex items-center gap-2">
                  <input type="color" value={piece.accentColor ?? "#178C9C"} onChange={(e) => set((p) => void (p.accentColor = e.target.value.toUpperCase()))} className="h-9 w-12 cursor-pointer rounded-lg border border-line" />
                  {piece.accentColor && (
                    <button className="btn btn-ghost btn-sm" onClick={() => set((p) => void delete p.accentColor)}>
                      Usar padrão
                    </button>
                  )}
                </div>
              </Field>
              <Field label="Cor de fundo personalizada" hint="Opcional. Substitui a cor do tema.">
                <div className="flex items-center gap-2">
                  <input type="color" value={piece.backgroundColor ?? "#F7FAFA"} onChange={(e) => set((p) => void (p.backgroundColor = e.target.value.toUpperCase()))} className="h-9 w-12 cursor-pointer rounded-lg border border-line" />
                  {piece.backgroundColor && (
                    <button className="btn btn-ghost btn-sm" onClick={() => set((p) => void delete p.backgroundColor)}>
                      Usar tema
                    </button>
                  )}
                </div>
              </Field>
              <Field label="Tempo de exibição (segundos)">
                <TextInput type="number" min={3} max={300} value={piece.durationSec} onChange={(e) => set((p) => void (p.durationSec = Math.max(3, Math.min(300, Number(e.target.value) || 8))))} />
              </Field>
              <Field label="Transição de entrada">
                <Select value={piece.transition} onChange={(e) => set((p) => void (p.transition = e.target.value as Piece["transition"]))} options={Object.entries(TRANSITION_PRESETS).map(([value, t]) => ({ value, label: t.label }))} />
              </Field>
            </div>
          </Section>

          <Section title="Aprovação e registro" description="Conteúdos clínicos novos ou alterados só são publicados depois de aprovados.">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Toggle
                  checked={piece.approval.requiresApproval}
                  onChange={(v) => set((p) => void (p.approval.requiresApproval = v))}
                  label="Conteúdo clínico (exige aprovação)"
                  hint="Especialidades, tratamentos, orientações de saúde e campanhas de saúde."
                />
              </div>
              <Field label="Situação">
                <Select
                  value={piece.approval.status}
                  onChange={(e) =>
                    set((p) => {
                      p.approval.status = e.target.value as Piece["approval"]["status"];
                      if (p.approval.status === "aprovado" && !p.approval.approvedAt) p.approval.approvedAt = new Date().toISOString().slice(0, 10);
                      if (p.approval.status !== "aprovado") p.approval.approvedAt = "";
                    })
                  }
                  options={Object.entries(APPROVAL_LABELS).map(([value, l]) => ({ value, label: l }))}
                />
              </Field>
              <Field label="Data de aprovação">
                <TextInput type="date" value={piece.approval.approvedAt} onChange={(e) => set((p) => void (p.approval.approvedAt = e.target.value))} />
              </Field>
              <Field label="Responsável pela criação">
                <TextInput value={piece.approval.createdBy} onChange={(e) => set((p) => void (p.approval.createdBy = e.target.value))} placeholder={user} />
              </Field>
              <Field label="Responsável pela revisão">
                <TextInput value={piece.approval.reviewedBy} onChange={(e) => set((p) => void (p.approval.reviewedBy = e.target.value))} placeholder="Nome e registro profissional" />
              </Field>
              <Field label="Autorização de imagem">
                <Select
                  value={piece.approval.imageAuthorization}
                  onChange={(e) => set((p) => void (p.approval.imageAuthorization = e.target.value as Piece["approval"]["imageAuthorization"]))}
                  options={[
                    { value: "pendente", label: "Pendente" },
                    { value: "confirmada", label: "Confirmada" },
                    { value: "nao-se-aplica", label: "Não se aplica" },
                  ]}
                />
              </Field>
              <Field label="Origem da mídia">
                <TextInput value={piece.approval.mediaOrigin} onChange={(e) => set((p) => void (p.approval.mediaOrigin = e.target.value))} />
              </Field>
              <Field label="Observações internas" className="sm:col-span-2">
                <TextArea rows={2} value={piece.approval.notes} onChange={(e) => set((p) => void (p.approval.notes = e.target.value))} />
              </Field>
              {piece.approval.status === "aprovado" && piece.approval.requiresApproval && !piece.approval.reviewedBy && (
                <p className="text-[12.5px] font-medium text-warn sm:col-span-2">Informe o responsável pela revisão para registrar a aprovação.</p>
              )}
            </div>
          </Section>
        </div>

        {/* Prévia */}
        <div className="xl:sticky xl:top-20 xl:self-start">
          <div className="card space-y-4 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-[16px] font-semibold">Prévia</p>
              <div className="ml-auto flex rounded-full bg-mist p-0.5 ring-1 ring-line">
                {(["ambos", "horizontal", "vertical"] as const).map((v) => (
                  <button key={v} onClick={() => setView(v)} className={cn("rounded-full px-3 py-1 text-[12.5px] font-semibold", view === v ? "bg-white text-ink shadow" : "text-muted")}>
                    {v === "ambos" ? "Ambas" : v === "horizontal" ? "16:9" : "9:16"}
                  </button>
                ))}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setReplay((r) => r + 1)}>
                <RefreshCw size={14} /> Repetir
              </button>
            </div>
            {debounced && (
              <div className={cn("grid items-start gap-4", view === "ambos" ? "grid-cols-[1fr_0.42fr]" : "grid-cols-1")}>
                {(view === "ambos" || view === "horizontal") && (
                  <div>
                    <PiecePlayer piece={debounced} data={working} orientation="horizontal" replayKey={replay} />
                    {!piece.orientations.includes("horizontal") && <p className="mt-1 text-[12px] text-warn">Esta peça não é exibida em TVs horizontais.</p>}
                  </div>
                )}
                {(view === "ambos" || view === "vertical") && (
                  <div className={view === "vertical" ? "mx-auto w-full max-w-[340px]" : ""}>
                    <PiecePlayer piece={debounced} data={working} orientation="vertical" replayKey={replay} />
                    {!piece.orientations.includes("vertical") && <p className="mt-1 text-[12px] text-warn">Esta peça não é exibida em TVs verticais.</p>}
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[12.5px] text-muted">
              <span>Mesmo motor de reprodução das TVs · {piece.durationSec} s · {TRANSITION_PRESETS[piece.transition].label}</span>
              <Link href="/admin/previa" className="inline-flex items-center gap-1 font-semibold text-teal-ink">
                <MonitorPlay size={14} /> Prévia da programação
              </Link>
            </div>
          </div>
        </div>
      </div>

      {picker && (
        <MediaPicker open onClose={() => setPicker(null)} kind={picker.kind} selected={picker.selected} onPick={picker.onPick} title={picker.title} />
      )}

      <Modal open={addToPl} onClose={() => setAddToPl(false)} title="Adicionar à programação">
        <div className="space-y-2">
          {working.playlists.map((pl) => {
            const screens = working.screens.filter((s) => s.playlistId === pl.id).map((s) => s.name);
            return (
              <button
                key={pl.id}
                className="flex w-full items-center justify-between rounded-xl border border-line px-3 py-2.5 text-left hover:bg-mist"
                onClick={() => {
                  update((d) => {
                    d.playlists.find((x) => x.id === pl.id)?.items.push(playlistItem(id));
                  });
                  setAddToPl(false);
                  toast(`Adicionada ao final de “${pl.name}”. Salve o rascunho e publique para levar às TVs.`);
                }}
              >
                <span>
                  <span className="block text-[14px] font-semibold">{pl.name}</span>
                  <span className="text-[12px] text-muted">{screens.length ? screens.join(", ") : "Sem telas"} · {pl.items.length} peças</span>
                </span>
                <Plus size={16} />
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
