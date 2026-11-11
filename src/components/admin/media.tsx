"use client";
import { Check, Film, ImagePlus, Loader2, Search, UploadCloud, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { Media, MediaCategory } from "@/types";
import { useAdmin, type UploadMeta } from "./store";
import { Field, Modal, Select, TextInput, Toggle, useFeedback } from "./ui";
import { adminMediaUrl } from "@/lib/media-url";
import { MEDIA_CATEGORY_LABELS } from "@/lib/templates-meta";
import { mediaCategorySchema } from "@/lib/schema";
import { cn, formatBytes } from "@/lib/utils";

export const CATEGORY_OPTIONS = mediaCategorySchema.options.map((c) => ({ value: c, label: MEDIA_CATEGORY_LABELS[c] }));
export const AUTH_OPTIONS = [
  { value: "pendente", label: "Pendente de confirmação" },
  { value: "autorizada", label: "Uso autorizado" },
  { value: "nao-requer", label: "Não requer (marca, arte sem pessoas)" },
  { value: "restrita", label: "Restrita (não exibir)" },
];

/* ------------------------------------------------------------------ */
/* Otimização no navegador                                             */
/* ------------------------------------------------------------------ */

const ACCEPT = "image/webp,image/jpeg,image/png,video/mp4,video/webm";

/** Converte para WebP e limita o tamanho (preserva transparência). Artes prontas usam qualidade maior. */
export async function optimizeImage(file: File, art: boolean): Promise<{ file: File; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const maxSide = art ? 2400 : 2560;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const encode = (type: string, q: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, q));
  let blob = await encode("image/webp", art ? 0.93 : 0.86);
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", 0.9);
  canvas.width = canvas.height = 0;
  if (!blob) return { file, width: w, height: h };
  // Mantém o original se ele já for menor e aceito.
  if (scale === 1 && file.size <= blob.size && file.size < 3.8 * 1024 * 1024) return { file, width: w, height: h };
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return { file: new File([blob], file.name.replace(/\.[^.]+$/, "") + "." + ext, { type: blob.type }), width: w, height: h };
}

export function videoMeta(file: File): Promise<{ width: number; height: number; durationSec: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.onloadedmetadata = () => {
      resolve({ width: v.videoWidth, height: v.videoHeight, durationSec: Math.round(v.duration * 10) / 10 });
      URL.revokeObjectURL(url);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Vídeo incompatível com este navegador."));
    };
    v.src = url;
  });
}

interface Pending {
  key: string;
  original: File;
  preview: string;
  meta: UploadMeta;
}

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

export function Uploader({ defaultCategory = "institucional", onDone, compact }: { defaultCategory?: MediaCategory; onDone?: (m: Media[]) => void; compact?: boolean }) {
  const { upload, saving } = useAdmin();
  const { toast } = useFeedback();
  const [pending, setPending] = useState<Pending[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const add = (files: FileList | File[]) => {
    const list = [...files].filter((f) => ACCEPT.split(",").includes(f.type));
    if (list.length < [...files].length) toast("Alguns arquivos foram ignorados: use WebP, JPEG, PNG, MP4 ou WebM.", "info");
    setPending((p) => [
      ...p,
      ...list.map((f) => ({
        key: `${f.name}-${f.size}-${Math.random()}`,
        original: f,
        preview: URL.createObjectURL(f),
        meta: {
          name: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 120),
          category: f.type.startsWith("video") ? ("videos" as MediaCategory) : defaultCategory,
          authorization: "pendente" as const,
          origin: "",
          illustrative: false,
        },
      })),
    ]);
  };

  const send = async () => {
    setBusy(true);
    try {
      const files: File[] = [];
      const metas: UploadMeta[] = [];
      for (const p of pending) {
        if (p.original.type.startsWith("image/")) {
          const o = await optimizeImage(p.original, p.meta.category === "artes-prontas" || p.meta.category === "marca");
          files.push(o.file);
          metas.push({ ...p.meta, width: o.width, height: o.height });
        } else {
          const v = await videoMeta(p.original);
          files.push(p.original);
          metas.push({ ...p.meta, ...v });
        }
      }
      const created = await upload(files, metas);
      pending.forEach((p) => URL.revokeObjectURL(p.preview));
      setPending([]);
      toast(`${created.length} mídia(s) enviada(s) e salvas no rascunho.`);
      onDone?.(created);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha no envio", "error");
    } finally {
      setBusy(false);
    }
  };

  const setMeta = (key: string, patch: Partial<UploadMeta>) => setPending((list) => list.map((p) => (p.key === key ? { ...p, meta: { ...p.meta, ...patch } } : p)));

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
        onClick={() => input.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 text-center transition",
          compact ? "py-6" : "py-10",
          drag ? "border-teal bg-pale" : "border-line-strong/70 bg-white hover:bg-mist",
        )}
      >
        <UploadCloud className="text-teal" size={compact ? 24 : 30} />
        <p className="text-[14.5px] font-semibold">Arraste fotos, artes ou vídeos aqui</p>
        <p className="text-[12.5px] text-muted">ou clique para escolher · WebP, JPEG, PNG, MP4, WebM · imagens são otimizadas automaticamente</p>
        <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => e.target.files && add(e.target.files)} />
      </div>
      {pending.length > 0 && (
        <div className="space-y-3">
          {pending.map((p) => (
            <div key={p.key} className="grid gap-3 rounded-2xl border border-line bg-white p-3 sm:grid-cols-[96px_1fr_auto]">
              <div className="checker flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl">
                {p.original.type.startsWith("video") ? <Film className="text-muted" /> : <img src={p.preview} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Nome">
                  <TextInput value={p.meta.name} onChange={(e) => setMeta(p.key, { name: e.target.value })} />
                </Field>
                <Field label="Categoria">
                  <Select value={p.meta.category} options={CATEGORY_OPTIONS} onChange={(e) => setMeta(p.key, { category: e.target.value as MediaCategory })} />
                </Field>
                <Field label="Autorização de uso">
                  <Select value={p.meta.authorization} options={AUTH_OPTIONS} onChange={(e) => setMeta(p.key, { authorization: e.target.value as Media["authorization"] })} />
                </Field>
                <Field label="Origem (fotógrafo, banco, agência…)">
                  <TextInput value={p.meta.origin ?? ""} onChange={(e) => setMeta(p.key, { origin: e.target.value })} />
                </Field>
                <div className="sm:col-span-2">
                  <Toggle checked={Boolean(p.meta.illustrative)} onChange={(v) => setMeta(p.key, { illustrative: v })} label="Imagem ilustrativa ou gerada por IA" hint="Nunca será apresentada como instalação real da clínica." />
                </div>
              </div>
              <button className="icon-btn self-start" onClick={() => setPending((l) => l.filter((x) => x.key !== p.key))} aria-label="Remover">
                <X size={16} />
              </button>
            </div>
          ))}
          <div className="flex items-center justify-end gap-2">
            <span className="mr-auto text-[12.5px] text-muted">{pending.length} arquivo(s) · {formatBytes(pending.reduce((s, p) => s + p.original.size, 0))} antes da otimização</span>
            <button className="btn btn-ghost" onClick={() => setPending([])} disabled={busy}>
              Cancelar
            </button>
            <button className="btn btn-primary" onClick={send} disabled={busy || saving}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />} Enviar {pending.length}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Seletor                                                             */
/* ------------------------------------------------------------------ */

export function MediaThumb({ m, className }: { m: Media; className?: string }) {
  return (
    <div className={cn("checker relative overflow-hidden rounded-xl", className)}>
      {m.kind === "video" ? (
        <div className="flex h-full w-full items-center justify-center bg-petrol text-white/80">
          <Film size={22} />
        </div>
      ) : (
        <img src={adminMediaUrl(m)} alt={m.alt || m.name} loading="lazy" className="h-full w-full object-cover" />
      )}
    </div>
  );
}

export function MediaPicker({
  open,
  onClose,
  onPick,
  kind = "image",
  selected,
  title = "Escolher mídia",
}: {
  open: boolean;
  onClose: () => void;
  onPick: (m: Media) => void;
  kind?: "image" | "video";
  selected?: string;
  title?: string;
}) {
  const { working } = useAdmin();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const list = useMemo(
    () =>
      working.media
        .filter((m) => !m.archived && m.kind === kind && m.authorization !== "restrita")
        .filter((m) => !cat || m.category === cat)
        .filter((m) => !q || `${m.name} ${m.tags.join(" ")} ${m.alt}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [working.media, kind, cat, q],
  );
  return (
    <Modal open={open} onClose={onClose} title={title} wide="xl">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar por nome ou etiqueta" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select className="!w-auto" value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "", label: "Todas as categorias" }, ...CATEGORY_OPTIONS]} />
        <button className="btn btn-ghost" onClick={() => setShowUpload((v) => !v)}>
          <ImagePlus size={16} /> Enviar nova
        </button>
      </div>
      {showUpload && (
        <div className="mb-4">
          <Uploader
            compact
            defaultCategory={(cat as MediaCategory) || "institucional"}
            onDone={(created) => {
              setShowUpload(false);
              const first = created.find((m) => m.kind === kind);
              if (first) onPick(first);
            }}
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {list.map((m) => (
          <button
            key={m.id}
            onClick={() => onPick(m)}
            className={cn("group rounded-2xl p-1.5 text-left transition hover:bg-pale", selected === m.id && "bg-pale ring-2 ring-teal")}
          >
            <MediaThumb m={m} className="aspect-square w-full" />
            <p className="mt-1.5 truncate text-[12.5px] font-medium">{m.name}</p>
            <p className="flex items-center gap-1 text-[11.5px] text-muted">
              {m.orientation === "horizontal" ? "Horizontal" : m.orientation === "vertical" ? "Vertical" : "Quadrada"} · {m.width}×{m.height}
              {selected === m.id && <Check size={12} className="ml-auto text-teal" />}
            </p>
            {m.authorization === "pendente" && <p className="text-[11px] font-semibold text-warn">Autorização pendente</p>}
            {m.illustrative && <p className="text-[11px] text-muted">Ilustrativa</p>}
          </button>
        ))}
        {!list.length && <p className="col-span-full py-10 text-center text-[14px] text-muted">Nenhuma mídia encontrada.</p>}
      </div>
    </Modal>
  );
}
