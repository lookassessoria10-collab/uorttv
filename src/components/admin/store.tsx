"use client";
/**
 * Estado do painel: rascunho em edição (working), última versão salva (server), publicado e implantado.
 * Toda alteração fica local até "Salvar rascunho" (ou um upload, que salva junto).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ContentData, DraftDoc, Media, PublishState, PublishedStore } from "@/types";
import { clone } from "@/lib/utils";
import type { PublishScope } from "@/lib/publish";

export interface DeployedInfo {
  version: number;
  versionId: string;
  publishedAt: string;
}

interface PendingDeploy {
  version: number;
  versionId: string;
  commitSha?: string;
  at: number;
}

export interface UploadMeta {
  name: string;
  category: Media["category"];
  alt?: string;
  origin?: string;
  authorization: Media["authorization"];
  authorizationNotes?: string;
  illustrative?: boolean;
  tags?: string[];
  specialties?: string[];
  campaignIds?: string[];
  width?: number;
  height?: number;
  durationSec?: number;
}

interface AdminCtx {
  ready: boolean;
  error: string | null;
  user: string;
  storage: { mode: "local" | "github"; writable: boolean };
  problems: string[];
  server: DraftDoc | null;
  working: ContentData;
  dirty: boolean;
  saving: boolean;
  published: PublishedStore | null;
  deployed: DeployedInfo | null;
  pendingDeploy: PendingDeploy | null;
  status: PublishState;
  lastError: string | null;
  update: (fn: (d: ContentData) => void) => void;
  replace: (d: ContentData) => void;
  save: (message?: string) => Promise<boolean>;
  discard: () => void;
  reload: () => Promise<void>;
  upload: (files: File[], metas: UploadMeta[]) => Promise<Media[]>;
  publish: (scope: PublishScope, notes: string) => Promise<{ ok: boolean; errors?: string[]; warnings?: string[] }>;
  checkDeploy: () => Promise<void>;
}

const Ctx = createContext<AdminCtx | null>(null);
const LOCAL_KEY = "uorttv:admin:working";
const DEPLOY_KEY = "uorttv:admin:pending-deploy";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
    throw new Error("Sessão expirada");
  }
  if (!res.ok) {
    const err = new Error(body.error || (body.errors?.[0] ?? `Erro ${res.status}`)) as Error & { status?: number; body?: unknown };
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body as T;
}

const EMPTY = {} as ContentData;

export function AdminProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState("");
  const [storage, setStorage] = useState<AdminCtx["storage"]>({ mode: "local", writable: true });
  const [problems, setProblems] = useState<string[]>([]);
  const [server, setServer] = useState<DraftDoc | null>(null);
  const [working, setWorking] = useState<ContentData>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState<PublishedStore | null>(null);
  const [deployed, setDeployed] = useState<DeployedInfo | null>(null);
  const [pendingDeploy, setPendingDeploy] = useState<PendingDeploy | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const serverRef = useRef<DraftDoc | null>(null);
  serverRef.current = server;

  const dirty = useMemo(() => Boolean(server) && JSON.stringify(server!.data) !== JSON.stringify(working), [server, working]);

  const load = useCallback(async (keepLocal = true) => {
    try {
      const r = await api<{
        user: string;
        drafts: DraftDoc;
        published: PublishedStore;
        deployed: DeployedInfo;
        storage: AdminCtx["storage"];
        problems: string[];
      }>("/api/admin/drafts");
      setUser(r.user);
      setServer(r.drafts);
      setPublished(r.published);
      setDeployed(r.deployed);
      setStorage(r.storage);
      setProblems(r.problems);
      let data = r.drafts.data;
      if (keepLocal) {
        // Recupera edições não salvas desta mesma revisão (ex.: aba fechada por engano).
        try {
          const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
          if (saved && saved.revision === r.drafts.revision && saved.data) data = saved.data;
        } catch {
          /* ignore */
        }
      }
      setWorking(clone(data));
      try {
        const pd = JSON.parse(localStorage.getItem(DEPLOY_KEY) || "null") as PendingDeploy | null;
        if (pd && pd.version > r.deployed.version) setPendingDeploy(pd);
        else localStorage.removeItem(DEPLOY_KEY);
      } catch {
        /* ignore */
      }
      setReady(true);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar os dados");
    }
  }, []);

  useEffect(() => {
    void load(true);
  }, [load]);

  // Cópia local das edições não salvas.
  useEffect(() => {
    if (!server) return;
    const t = setTimeout(() => {
      try {
        if (dirty) localStorage.setItem(LOCAL_KEY, JSON.stringify({ revision: server.revision, data: working }));
        else localStorage.removeItem(LOCAL_KEY);
      } catch {
        /* ignore */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [working, dirty, server]);

  // Aviso ao sair com alterações não salvas.
  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBefore);
    return () => window.removeEventListener("beforeunload", onBefore);
  }, [dirty]);

  const update = useCallback((fn: (d: ContentData) => void) => {
    setWorking((prev) => {
      const next = clone(prev);
      fn(next);
      return next;
    });
  }, []);

  const save = useCallback(
    async (message?: string) => {
      const base = serverRef.current;
      if (!base) return false;
      setSaving(true);
      setLastError(null);
      try {
        const r = await api<{ drafts: DraftDoc }>("/api/admin/drafts", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: working, baseRevision: base.revision, message }),
        });
        setServer(r.drafts);
        setWorking(clone(r.drafts.data));
        return true;
      } catch (e) {
        const err = e as Error & { status?: number };
        setLastError(err.status === 409 ? "Outra pessoa salvou alterações. Recarregue para continuar (suas edições ficam guardadas neste navegador)." : err.message);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [working],
  );

  const upload = useCallback(
    async (files: File[], metas: UploadMeta[]) => {
      const base = serverRef.current;
      if (!base) return [];
      setSaving(true);
      setLastError(null);
      const created: Media[] = [];
      try {
        // Lotes de até ~4 MB por requisição (limite da Vercel).
        let batch: number[] = [];
        let size = 0;
        const batches: number[][] = [];
        files.forEach((f, i) => {
          if (batch.length && (size + f.size > 3.8 * 1024 * 1024 || batch.length >= 8)) {
            batches.push(batch);
            batch = [];
            size = 0;
          }
          batch.push(i);
          size += f.size;
        });
        if (batch.length) batches.push(batch);

        let rev = base.revision;
        let data = working;
        for (const b of batches) {
          const form = new FormData();
          form.set("baseRevision", String(rev));
          form.set("data", JSON.stringify(data));
          for (const i of b) {
            form.append("files", files[i]);
            form.append("meta", JSON.stringify(metas[i]));
          }
          const r = await api<{ drafts: DraftDoc; created: Media[] }>("/api/admin/media", { method: "POST", body: form });
          rev = r.drafts.revision;
          data = r.drafts.data;
          created.push(...r.created);
          setServer(r.drafts);
          setWorking(clone(r.drafts.data));
        }
        return created;
      } catch (e) {
        const err = e as Error & { status?: number };
        setLastError(err.status === 409 ? "Conflito de edição: recarregue antes de enviar." : err.message);
        throw e;
      } finally {
        setSaving(false);
      }
    },
    [working],
  );

  const publish = useCallback(
    async (scope: PublishScope, notes: string) => {
      const base = serverRef.current;
      if (!base) return { ok: false, errors: ["Dados não carregados."] };
      setPublishing(true);
      setLastError(null);
      try {
        const r = await api<{ ok: true; version: number; versionId: string; commitSha?: string; mode: string; warnings: string[]; drafts: DraftDoc }>(
          "/api/admin/publish",
          { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope, notes, baseRevision: base.revision }) },
        );
        setServer(r.drafts);
        setWorking(clone(r.drafts.data));
        const pd = { version: r.version, versionId: r.versionId, commitSha: r.commitSha, at: Date.now() };
        setPendingDeploy(pd);
        try {
          localStorage.setItem(DEPLOY_KEY, JSON.stringify(pd));
        } catch {
          /* ignore */
        }
        await load(false);
        return { ok: true, warnings: r.warnings };
      } catch (e) {
        const err = e as Error & { body?: { errors?: string[]; warnings?: string[] } };
        setLastError(err.message);
        return { ok: false, errors: err.body?.errors ?? [err.message], warnings: err.body?.warnings };
      } finally {
        setPublishing(false);
      }
    },
    [load],
  );

  // Confirmação da implantação: a versão servida pelo site precisa chegar à versão publicada.
  const checkDeploy = useCallback(async () => {
    try {
      const v = await fetch("/api/version", { cache: "no-store" }).then((r) => r.json());
      setDeployed(v);
      setPendingDeploy((pd) => {
        if (pd && v.version >= pd.version) {
          try {
            localStorage.removeItem(DEPLOY_KEY);
          } catch {
            /* ignore */
          }
          return null;
        }
        return pd;
      });
    } catch {
      /* sem conexão */
    }
  }, []);

  useEffect(() => {
    if (!pendingDeploy) return;
    void checkDeploy();
    const t = setInterval(checkDeploy, 10_000);
    return () => clearInterval(t);
  }, [pendingDeploy, checkDeploy]);

  const status: PublishState = useMemo(() => {
    if (lastError) return "erro";
    if (publishing) return "publicando";
    if (dirty) return "rascunho";
    if (pendingDeploy) return "aguardando-implantacao";
    if (server && server.revision > server.publishedRevision) return "salvo";
    return "publicado";
  }, [lastError, publishing, dirty, pendingDeploy, server, published]);

  const value: AdminCtx = {
    ready,
    error,
    user,
    storage,
    problems,
    server,
    working,
    dirty,
    saving,
    published,
    deployed,
    pendingDeploy,
    status,
    lastError,
    update,
    replace: (d) => setWorking(clone(d)),
    save,
    discard: () => server && setWorking(clone(server.data)),
    reload: () => load(false),
    upload,
    publish,
    checkDeploy,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdmin() {
  const c = useContext(Ctx);
  if (!c) throw new Error("AdminProvider ausente");
  return c;
}
