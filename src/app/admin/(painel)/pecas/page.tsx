"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Copy, Plus, Search } from "lucide-react";
import { useState } from "react";
import { useAdmin } from "@/components/admin/store";
import { Empty, PageHeader, Pill, Select, useFeedback } from "@/components/admin/ui";
import { PieceThumb } from "@/components/admin/previews";
import { APPROVAL_LABELS, APPROVAL_TONE, CATEGORY_LABELS, TEMPLATE_BY_ID } from "@/lib/templates-meta";
import { pieceCategorySchema } from "@/lib/schema";
import { clone, uniqueId } from "@/lib/utils";

export default function PiecesPage() {
  const { working, update } = useAdmin();
  const { toast } = useFeedback();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [appr, setAppr] = useState("");
  const [archived, setArchived] = useState(false);

  const used = new Set([...working.playlists.flatMap((p) => p.items.map((i) => i.pieceId)), ...working.campaigns.flatMap((c) => c.pieceIds)]);
  const list = working.pieces
    .filter((p) => p.archived === archived)
    .filter((p) => !cat || p.category === cat)
    .filter((p) => !appr || p.approval.status === appr)
    .filter((p) => !q || `${p.name} ${p.content.title} ${p.content.highlight}`.toLowerCase().includes(q.toLowerCase()));

  const duplicate = (id: string) => {
    const src = working.pieces.find((p) => p.id === id);
    if (!src) return;
    const newId = uniqueId(`${src.id}-copia`, working.pieces.map((p) => p.id));
    update((d) => {
      const c = clone(src);
      c.id = newId;
      c.name = `${src.name} (cópia)`;
      c.createdAt = c.updatedAt = new Date().toISOString();
      c.approval = { ...c.approval, status: "rascunho", reviewedBy: "", approvedAt: "" };
      d.pieces.push(c);
    });
    toast("Peça duplicada no rascunho.");
    router.push(`/admin/pecas/${newId}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Peças"
        subtitle="Cada peça é criada uma vez e tem composições próprias para TV horizontal (16:9) e vertical (9:16)."
        actions={
          <Link href="/admin/pecas/nova" className="btn btn-primary">
            <Plus size={16} /> Nova peça
          </Link>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar peça" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select
          className="!w-auto"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          options={[{ value: "", label: "Todas as categorias" }, ...pieceCategorySchema.options.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))]}
        />
        <Select
          className="!w-auto"
          value={appr}
          onChange={(e) => setAppr(e.target.value)}
          options={[{ value: "", label: "Qualquer aprovação" }, ...Object.entries(APPROVAL_LABELS).map(([value, label]) => ({ value, label }))]}
        />
        <button className="btn btn-ghost" onClick={() => setArchived((v) => !v)}>
          {archived ? <ArchiveRestore size={16} /> : <Archive size={16} />} {archived ? "Ver ativas" : "Ver arquivadas"}
        </button>
      </div>

      {list.length === 0 ? (
        <Empty title="Nenhuma peça encontrada" action={<Link href="/admin/pecas/nova" className="btn btn-primary">Criar peça</Link>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((p) => (
            <div key={p.id} className="card overflow-hidden p-3">
              <Link href={`/admin/pecas/${p.id}`} className="flex gap-3">
                <div className="min-w-0 flex-[16]">
                  <PieceThumb piece={p} data={working} orientation="horizontal" />
                </div>
                <div className="flex-[5]">
                  <PieceThumb piece={p} data={working} orientation="vertical" />
                </div>
              </Link>
              <div className="mt-3 flex items-start justify-between gap-2 px-1">
                <Link href={`/admin/pecas/${p.id}`} className="min-w-0">
                  <p className="truncate text-[14.5px] font-semibold">{p.name}</p>
                  <p className="text-[12.5px] text-muted">
                    {TEMPLATE_BY_ID[p.template]?.label} · {p.durationSec} s · {p.orientations.length === 2 ? "16:9 e 9:16" : p.orientations[0] === "horizontal" ? "só 16:9" : "só 9:16"}
                  </p>
                </Link>
                <button className="icon-btn" title="Duplicar" onClick={() => duplicate(p.id)}>
                  <Copy size={16} />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                <Pill tone={APPROVAL_TONE[p.approval.status]}>{APPROVAL_LABELS[p.approval.status]}</Pill>
                {p.approval.requiresApproval && <Pill tone="info">Conteúdo clínico</Pill>}
                {used.has(p.id) ? <Pill tone="neutral">Na programação</Pill> : <Pill tone="neutral">Fora da programação</Pill>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
