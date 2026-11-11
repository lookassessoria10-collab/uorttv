"use client";
import { AlertTriangle, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Modal, TextArea, useFeedback } from "./ui";
import { useAdmin } from "./store";
import type { PublishScope } from "@/lib/publish";

interface CheckResult {
  errors: string[];
  warnings: string[];
  diff: { changedScreenIds: string[]; settings: boolean; campaigns: { total: number }; pieces: { total: number } };
}

export function PublishDialog({ open, onClose, initialScreens }: { open: boolean; onClose: () => void; initialScreens?: string[] }) {
  const { working, server, dirty, save, publish, storage, published } = useAdmin();
  const { toast } = useFeedback();
  const [scope, setScope] = useState<PublishScope>({ screenIds: [], campaigns: true, settings: true });
  const [notes, setNotes] = useState("");
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ errors?: string[]; warnings?: string[] } | null>(null);

  const removedScreens = (published?.data.screens ?? []).filter((s) => !(working.screens ?? []).some((w) => w.id === s.id));

  const runCheck = useCallback(async (sc: PublishScope) => {
    setChecking(true);
    try {
      const res = await fetch("/api/admin/publish/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope: sc }) });
      const body = await res.json();
      if (res.ok) setCheck(body);
      else setCheck({ errors: [body.error ?? "Falha na verificação"], warnings: [], diff: { changedScreenIds: [], settings: false, campaigns: { total: 0 }, pieces: { total: 0 } } });
    } finally {
      setChecking(false);
    }
  }, []);

  // Ao abrir: salva o rascunho (a publicação parte do que está salvo) e pré-seleciona as telas alteradas.
  useEffect(() => {
    if (!open) return;
    setResult(null);
    setNotes("");
    (async () => {
      if (dirty) {
        const ok = await save("UORT TV: rascunho salvo antes de publicar");
        if (!ok) return;
      }
      const res = await fetch("/api/admin/publish/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: { screenIds: [], campaigns: false, settings: false } }),
      });
      const body = (await res.json()) as CheckResult;
      const changed = initialScreens?.length ? initialScreens : body.diff?.changedScreenIds ?? [];
      const sc = { screenIds: changed.length ? changed : working.screens.map((s) => s.id), campaigns: (body.diff?.campaigns.total ?? 1) > 0, settings: body.diff?.settings ?? true };
      setScope(sc);
      void runCheck(sc);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggleScreen = (id: string) => {
    const next = { ...scope, screenIds: scope.screenIds.includes(id) ? scope.screenIds.filter((x) => x !== id) : [...scope.screenIds, id] };
    setScope(next);
    void runCheck(next);
  };
  const setFlag = (k: "campaigns" | "settings", v: boolean) => {
    const next = { ...scope, [k]: v };
    setScope(next);
    void runCheck(next);
  };

  const doPublish = async () => {
    setBusy(true);
    const r = await publish(scope, notes);
    setBusy(false);
    setResult(r);
    if (r.ok) {
      toast(storage.mode === "github" ? "Publicação enviada ao GitHub. Aguardando a implantação na Vercel." : "Publicado. As TVs adotam a nova versão no próximo ciclo.");
      onClose();
    }
  };

  if (!open || !working.screens) return null;
  const errors = result?.errors ?? check?.errors ?? [];
  const warnings = result?.warnings ?? check?.warnings ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Publicar alterações"
      wide
      footer={
        <>
          <span className="mr-auto text-[12.5px] text-muted">Revisão do rascunho: {server?.revision ?? "—"}</span>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-primary" disabled={busy || checking || errors.length > 0 || !server} onClick={doPublish}>
            {busy && <Loader2 size={16} className="animate-spin" />}
            Publicar
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="label">Telas que receberão esta versão</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {working.screens.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3 py-2.5 hover:bg-mist">
                <input type="checkbox" checked={scope.screenIds.includes(s.id)} onChange={() => toggleScreen(s.id)} className="h-4 w-4 accent-[#0C5E6B]" />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium">{s.name}</span>
                  <span className="block text-[12px] text-muted">
                    /tv/{s.slug} · {s.orientation === "horizontal" ? "16:9" : "9:16"}
                    {check?.diff.changedScreenIds.includes(s.id) && <span className="ml-1 font-semibold text-warn">· alterada</span>}
                  </span>
                </span>
              </label>
            ))}
            {removedScreens.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-danger/40 px-3 py-2.5">
                <input type="checkbox" checked={scope.screenIds.includes(s.id)} onChange={() => toggleScreen(s.id)} className="h-4 w-4" />
                <span className="text-[13px] text-danger">Remover “{s.name}” da versão publicada</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-[12.5px] text-muted">Telas não selecionadas continuam com a programação publicada anteriormente.</p>
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" checked={scope.campaigns} onChange={(e) => setFlag("campaigns", e.target.checked)} className="h-4 w-4 accent-[#0C5E6B]" />
            Campanhas e agendamentos
          </label>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" checked={scope.settings} onChange={(e) => setFlag("settings", e.target.checked)} className="h-4 w-4 accent-[#0C5E6B]" />
            Configurações institucionais e unidades
          </label>
        </div>
        <label className="block">
          <span className="label">Observação da publicação (opcional)</span>
          <TextArea rows={2} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: novos horários do feriado" />
        </label>

        <div className="rounded-2xl border border-line bg-mist/60 p-4">
          {checking ? (
            <p className="flex items-center gap-2 text-[14px] text-muted">
              <Loader2 size={16} className="animate-spin" /> Validando dados, aprovações e mídias…
            </p>
          ) : errors.length ? (
            <div className="space-y-1.5">
              <p className="flex items-center gap-2 text-[14px] font-semibold text-danger">
                <XCircle size={16} /> Corrija antes de publicar
              </p>
              {errors.map((e, i) => (
                <p key={i} className="text-[13px] text-danger">
                  • {e}
                </p>
              ))}
            </div>
          ) : (
            <p className="flex items-center gap-2 text-[14px] font-semibold text-ok">
              <CheckCircle2 size={16} /> Tudo certo para publicar.
            </p>
          )}
          {warnings.length > 0 && (
            <div className="mt-3 space-y-1">
              {warnings.map((w, i) => (
                <p key={i} className="flex items-start gap-2 text-[13px] text-warn">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {w}
                </p>
              ))}
            </div>
          )}
        </div>
        <p className="text-[12.5px] text-muted">
          {storage.mode === "github"
            ? "A publicação grava um commit no GitHub. A Vercel implanta a nova versão em seguida; o painel confirma quando o site passar a servir esta versão. As TVs trocam de programação no reinício do ciclo."
            : "Modo local: os arquivos do projeto são atualizados imediatamente. As TVs trocam de programação no reinício do ciclo."}
        </p>
      </div>
    </Modal>
  );
}
