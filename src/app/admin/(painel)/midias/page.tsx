"use client";
import Link from "next/link";
import { Archive, ArchiveRestore, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { Media } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Empty, Field, Modal, PageHeader, Pill, Select, TextArea, TextInput, Toggle, useFeedback } from "@/components/admin/ui";
import { AUTH_OPTIONS, CATEGORY_OPTIONS, MediaThumb, Uploader } from "@/components/admin/media";
import { adminMediaUrl } from "@/lib/media-url";
import { MEDIA_CATEGORY_LABELS } from "@/lib/templates-meta";
import { mediaIdsOfPiece } from "@/lib/publish";
import { formatBytes, formatDateTime } from "@/lib/utils";

const AUTH_TONE = { autorizada: "ok", pendente: "warn", "nao-requer": "neutral", restrita: "danger" } as const;
const AUTH_LABEL = { autorizada: "Autorizada", pendente: "Autorização pendente", "nao-requer": "Não requer", restrita: "Restrita" } as const;

export default function MediaPage() {
  const { working, update } = useAdmin();
  const { toast } = useFeedback();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [orient, setOrient] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const usage = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of working.pieces) for (const id of mediaIdsOfPiece(p)) map.set(id, [...(map.get(id) ?? []), p.name]);
    const s = working.settings;
    if (s.brand.logoColorId) map.set(s.brand.logoColorId, [...(map.get(s.brand.logoColorId) ?? []), "Logotipo (configurações)"]);
    if (s.brand.logoWhiteId) map.set(s.brand.logoWhiteId, [...(map.get(s.brand.logoWhiteId) ?? []), "Logotipo branco (configurações)"]);
    for (const i of s.insurers) if (i.logoMediaId) map.set(i.logoMediaId, [...(map.get(i.logoMediaId) ?? []), `Convênio ${i.name}`]);
    return map;
  }, [working]);

  const list = working.media
    .filter((m) => showArchived === m.archived)
    .filter((m) => !cat || m.category === cat)
    .filter((m) => !orient || m.orientation === orient)
    .filter((m) => !q || `${m.name} ${m.tags.join(" ")} ${m.alt} ${m.specialties.join(" ")}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const current = working.media.find((m) => m.id === editing);
  const patch = (id: string, p: Partial<Media>) =>
    update((d) => {
      const m = d.media.find((x) => x.id === id);
      if (m) Object.assign(m, p);
    });

  return (
    <div className="space-y-6">
      <PageHeader title="Biblioteca de mídias" subtitle="Fotografias, artes prontas, logotipos e vídeos usados nas peças. Registre origem e autorização de uso." />
      <Uploader />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar por nome, etiqueta ou especialidade" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select className="!w-auto" value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "", label: "Todas as categorias" }, ...CATEGORY_OPTIONS]} />
        <Select
          className="!w-auto"
          value={orient}
          onChange={(e) => setOrient(e.target.value)}
          options={[
            { value: "", label: "Todas as orientações" },
            { value: "horizontal", label: "Horizontal" },
            { value: "vertical", label: "Vertical" },
            { value: "quadrada", label: "Quadrada" },
          ]}
        />
        <button className="btn btn-ghost" onClick={() => setShowArchived((v) => !v)}>
          {showArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />} {showArchived ? "Ver ativas" : "Ver arquivadas"}
        </button>
      </div>

      {list.length === 0 ? (
        <Empty title={showArchived ? "Nenhuma mídia arquivada" : "Nenhuma mídia encontrada"} text="Envie arquivos pelo quadro acima." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {list.map((m) => (
            <button key={m.id} onClick={() => setEditing(m.id)} className="card group overflow-hidden p-2 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
              <MediaThumb m={m} className="aspect-[4/3] w-full" />
              <div className="px-1 pb-1 pt-2">
                <p className="truncate text-[13.5px] font-semibold">{m.name}</p>
                <p className="text-[12px] text-muted">
                  {MEDIA_CATEGORY_LABELS[m.category]} · {m.width}×{m.height}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <Pill tone={AUTH_TONE[m.authorization]}>{AUTH_LABEL[m.authorization]}</Pill>
                  {m.illustrative && <Pill tone="info">Ilustrativa</Pill>}
                  {(usage.get(m.id)?.length ?? 0) > 0 && <Pill tone="neutral">Em uso</Pill>}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(current)}
        onClose={() => setEditing(null)}
        title={current?.name ?? ""}
        wide
        footer={
          current && (
            <>
              <button
                className="btn btn-ghost mr-auto"
                onClick={() => {
                  patch(current.id, { archived: !current.archived });
                  toast(current.archived ? "Mídia restaurada." : "Mídia arquivada (continua disponível para peças que já a usam).");
                  setEditing(null);
                }}
              >
                {current.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />} {current.archived ? "Restaurar" : "Arquivar"}
              </button>
              <button className="btn btn-primary" onClick={() => setEditing(null)}>
                Concluir
              </button>
            </>
          )
        }
      >
        {current && (
          <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">
            <div className="space-y-3">
              <div className="checker flex items-center justify-center overflow-hidden rounded-2xl">
                {current.kind === "video" ? (
                  <video src={adminMediaUrl(current)} controls muted className="max-h-[360px] w-full" />
                ) : (
                  <img src={adminMediaUrl(current)} alt={current.alt} className="max-h-[360px] w-full object-contain" />
                )}
              </div>
              <dl className="grid grid-cols-2 gap-2 text-[12.5px]">
                <dt className="text-muted">Dimensões</dt>
                <dd>
                  {current.width} × {current.height} ({current.orientation})
                </dd>
                <dt className="text-muted">Tamanho</dt>
                <dd>{formatBytes(current.bytes)}</dd>
                {current.durationSec && (
                  <>
                    <dt className="text-muted">Duração</dt>
                    <dd>{current.durationSec} s</dd>
                  </>
                )}
                <dt className="text-muted">Enviada em</dt>
                <dd>
                  {formatDateTime(current.createdAt)} {current.createdBy && `· ${current.createdBy}`}
                </dd>
                <dt className="text-muted">Arquivo</dt>
                <dd className="truncate">{current.file}</dd>
              </dl>
              <div>
                <p className="label">Usada em</p>
                {(usage.get(current.id) ?? []).length ? (
                  <ul className="space-y-1 text-[13px]">
                    {usage.get(current.id)!.map((u, i) => (
                      <li key={i}>• {u}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-muted">Nenhuma peça usa esta mídia.</p>
                )}
              </div>
            </div>
            <div className="space-y-3">
              <Field label="Nome">
                <TextInput value={current.name} onChange={(e) => patch(current.id, { name: e.target.value })} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Categoria">
                  <Select value={current.category} options={CATEGORY_OPTIONS} onChange={(e) => patch(current.id, { category: e.target.value as Media["category"] })} />
                </Field>
                <Field label="Autorização de uso">
                  <Select value={current.authorization} options={AUTH_OPTIONS} onChange={(e) => patch(current.id, { authorization: e.target.value as Media["authorization"] })} />
                </Field>
              </div>
              <Field label="Observações sobre a autorização">
                <TextArea rows={2} value={current.authorizationNotes} onChange={(e) => patch(current.id, { authorizationNotes: e.target.value })} />
              </Field>
              <Field label="Origem">
                <TextInput value={current.origin} onChange={(e) => patch(current.id, { origin: e.target.value })} />
              </Field>
              <Field label="Descrição (texto alternativo)">
                <TextInput value={current.alt} onChange={(e) => patch(current.id, { alt: e.target.value })} />
              </Field>
              <Field label="Etiquetas" hint="Separe por vírgulas.">
                <TextInput
                  value={current.tags.join(", ")}
                  onChange={(e) => patch(current.id, { tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 20) })}
                />
              </Field>
              <Field label="Especialidades associadas" hint="Ex.: Coluna, Joelho.">
                <TextInput
                  value={current.specialties.join(", ")}
                  onChange={(e) => patch(current.id, { specialties: e.target.value.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 20) })}
                />
              </Field>
              <Field label="Campanhas associadas">
                <div className="flex flex-wrap gap-2">
                  {working.campaigns.map((c) => (
                    <label key={c.id} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[13px]">
                      <input
                        type="checkbox"
                        checked={current.campaignIds.includes(c.id)}
                        onChange={(e) =>
                          patch(current.id, { campaignIds: e.target.checked ? [...current.campaignIds, c.id] : current.campaignIds.filter((x) => x !== c.id) })
                        }
                      />
                      {c.name}
                    </label>
                  ))}
                  {!working.campaigns.length && <span className="text-[13px] text-muted">Nenhuma campanha.</span>}
                </div>
              </Field>
              <Toggle checked={current.illustrative} onChange={(v) => patch(current.id, { illustrative: v })} label="Imagem ilustrativa ou gerada por IA" />
              <p className="text-[12px] text-muted">
                As alterações ficam no rascunho até você clicar em “Salvar rascunho”. Para trocar o arquivo, envie uma nova mídia e substitua nas peças (
                <Link className="text-teal-ink underline" href="/admin/pecas">
                  Peças
                </Link>
                ).
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
