"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import type { Orientation } from "@/types";
import { useAdmin } from "./store";
import { Modal, Pill } from "./ui";
import { PieceThumb } from "./previews";
import { APPROVAL_LABELS, APPROVAL_TONE, TEMPLATE_BY_ID } from "@/lib/templates-meta";

export function PiecePickerModal({
  open,
  onClose,
  onPick,
  orientation = "horizontal",
  exclude = [],
}: {
  open: boolean;
  onClose: () => void;
  onPick: (pieceId: string) => void;
  orientation?: Orientation;
  exclude?: string[];
}) {
  const { working } = useAdmin();
  const [q, setQ] = useState("");
  const list = working.pieces
    .filter((p) => !p.archived && !exclude.includes(p.id))
    .filter((p) => !q || `${p.name} ${p.content.title}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal open={open} onClose={onClose} title="Adicionar peça" wide="xl">
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-9" placeholder="Buscar peça" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => {
          const available = p.orientations.includes(orientation);
          return (
            <button key={p.id} onClick={() => onPick(p.id)} className="rounded-2xl p-2 text-left transition hover:bg-pale">
              <div className={orientation === "vertical" ? "mx-auto w-[55%]" : ""}>
                <PieceThumb piece={p} data={working} orientation={orientation} />
              </div>
              <p className="mt-2 truncate text-[13px] font-semibold">{p.name}</p>
              <p className="text-[12px] text-muted">{TEMPLATE_BY_ID[p.template]?.label} · {p.durationSec} s</p>
              <div className="mt-1 flex flex-wrap gap-1">
                <Pill tone={APPROVAL_TONE[p.approval.status]}>{APPROVAL_LABELS[p.approval.status]}</Pill>
                {!available && <Pill tone="danger">Sem versão {orientation === "horizontal" ? "16:9" : "9:16"}</Pill>}
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
