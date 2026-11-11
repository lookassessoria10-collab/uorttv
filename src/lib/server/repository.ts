import "server-only";
/**
 * Camada de persistência.
 *
 * - GitHubRepository (produção): lê e grava pela API do GitHub, exclusivamente no servidor.
 *   Cada operação gera UM commit com todos os arquivos relacionados (Git Data API),
 *   com atualização "fast-forward" da branch: se outro commit chegar antes, a operação é refeita
 *   e a pré-condição (revisão do rascunho) é verificada de novo.
 * - LocalRepository (desenvolvimento): grava nos arquivos do próprio projeto.
 *
 * Na Vercel o sistema de arquivos de execução é temporário: sem GitHub configurado, o painel não grava.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { env, githubConfigured } from "./env";

export interface RepoFile {
  path: string;
  /** Conteúdo em texto (UTF-8) ou binário. */
  content: string | Buffer;
}

export interface CommitGuard {
  path: string;
  /** Revisão esperada do JSON (campo "revision"). */
  revision: number;
}

export class ConflictError extends Error {
  constructor(public current?: unknown) {
    super("Conflito de edição: os dados foram alterados por outra pessoa.");
  }
}

export interface Repository {
  mode: "local" | "github";
  writable: boolean;
  readText(p: string): Promise<string | null>;
  readBinary(p: string): Promise<Buffer | null>;
  listFiles(prefix: string): Promise<Set<string>>;
  commit(files: RepoFile[], message: string, guard?: CommitGuard): Promise<{ commitSha?: string }>;
}

/* ------------------------------------------------------------------ */

class LocalRepository implements Repository {
  mode = "local" as const;
  writable = !env.onVercel;
  private root = process.cwd();
  private queue: Promise<unknown> = Promise.resolve();

  private abs(p: string) {
    const full = path.resolve(this.root, p);
    if (!full.startsWith(this.root)) throw new Error("Caminho inválido");
    return full;
  }
  async readText(p: string) {
    try {
      return await fs.readFile(this.abs(p), "utf8");
    } catch {
      return null;
    }
  }
  async readBinary(p: string) {
    try {
      return await fs.readFile(this.abs(p));
    } catch {
      return null;
    }
  }
  async listFiles(prefix: string) {
    const out = new Set<string>();
    try {
      for (const f of await fs.readdir(this.abs(prefix))) out.add(`${prefix.replace(/\/$/, "")}/${f}`);
    } catch {
      /* pasta inexistente */
    }
    return out;
  }
  commit(files: RepoFile[], _message: string, guard?: CommitGuard) {
    // Serializa gravações concorrentes no mesmo processo.
    const run = async () => {
      if (!this.writable) throw new Error("Sem GitHub configurado, não é possível gravar neste ambiente.");
      if (guard) {
        const cur = await this.readText(guard.path);
        if (cur) {
          const parsed = JSON.parse(cur);
          if (parsed.revision !== guard.revision) throw new ConflictError(parsed);
        }
      }
      // Grava binários primeiro e os JSON por último (os dados só apontam para arquivos que já existem).
      const ordered = [...files].sort((a, b) => Number(a.path.endsWith(".json")) - Number(b.path.endsWith(".json")));
      for (const f of ordered) {
        const full = this.abs(f.path);
        await fs.mkdir(path.dirname(full), { recursive: true });
        const tmp = `${full}.tmp-${process.pid}-${Date.now()}`;
        await fs.writeFile(tmp, f.content);
        await fs.rename(tmp, full);
      }
      return {};
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }
}

/* ------------------------------------------------------------------ */

class GitHubRepository implements Repository {
  mode = "github" as const;
  writable = true;
  private base = `https://api.github.com/repos/${env.githubOwner}/${env.githubRepo}`;
  private treeCache: { at: number; sha: string; paths: Set<string> } | null = null;

  private async api(url: string, init: RequestInit & { raw?: boolean } = {}) {
    const res = await fetch(url.startsWith("http") ? url : `${this.base}${url}`, {
      ...init,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${env.githubToken}`,
        Accept: init.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "uort-tv",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
    return res;
  }

  private async json<T>(url: string, init: RequestInit = {}): Promise<T> {
    const res = await this.api(url, init);
    if (!res.ok) {
      const msg = await res.text().catch(() => "");
      const err = new Error(`GitHub ${res.status}: ${msg.slice(0, 200)}`) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }
    return res.json() as Promise<T>;
  }

  private enc(p: string) {
    return p.split("/").map(encodeURIComponent).join("/");
  }

  async readAt(p: string, ref: string): Promise<Buffer | null> {
    const res = await this.api(`/contents/${this.enc(p)}?ref=${encodeURIComponent(ref)}`, { raw: true });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub ${res.status} ao ler ${p}`);
    return Buffer.from(await res.arrayBuffer());
  }

  async readText(p: string) {
    const b = await this.readAt(p, env.githubBranch);
    return b ? b.toString("utf8") : null;
  }
  async readBinary(p: string) {
    return this.readAt(p, env.githubBranch);
  }

  async listFiles(prefix: string) {
    const head = await this.json<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(env.githubBranch)}`);
    if (this.treeCache && this.treeCache.sha === head.object.sha) {
      return new Set([...this.treeCache.paths].filter((p) => p.startsWith(prefix)));
    }
    const tree = await this.json<{ tree: { path: string; type: string }[]; truncated: boolean }>(
      `/git/trees/${head.object.sha}?recursive=1`,
    );
    const paths = new Set(tree.tree.filter((t) => t.type === "blob").map((t) => t.path));
    this.treeCache = { at: Date.now(), sha: head.object.sha, paths };
    return new Set([...paths].filter((p) => p.startsWith(prefix)));
  }

  async commit(files: RepoFile[], message: string, guard?: CommitGuard) {
    let lastErr: unknown;
    for (let attempt = 0; attempt < 4; attempt++) {
      const ref = await this.json<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(env.githubBranch)}`);
      const parentSha = ref.object.sha;
      if (guard) {
        const cur = await this.readAt(guard.path, parentSha);
        if (cur) {
          const parsed = JSON.parse(cur.toString("utf8"));
          if (parsed.revision !== guard.revision) throw new ConflictError(parsed);
        }
      }
      const parent = await this.json<{ tree: { sha: string } }>(`/git/commits/${parentSha}`);
      const tree = [];
      for (const f of files) {
        const blob = await this.json<{ sha: string }>(`/git/blobs`, {
          method: "POST",
          body: JSON.stringify({
            content: Buffer.isBuffer(f.content) ? f.content.toString("base64") : Buffer.from(f.content, "utf8").toString("base64"),
            encoding: "base64",
          }),
        });
        tree.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
      }
      const newTree = await this.json<{ sha: string }>(`/git/trees`, {
        method: "POST",
        body: JSON.stringify({ base_tree: parent.tree.sha, tree }),
      });
      const commit = await this.json<{ sha: string }>(`/git/commits`, {
        method: "POST",
        body: JSON.stringify({ message, tree: newTree.sha, parents: [parentSha] }),
      });
      const upd = await this.api(`/git/refs/heads/${encodeURIComponent(env.githubBranch)}`, {
        method: "PATCH",
        body: JSON.stringify({ sha: commit.sha, force: false }),
      });
      if (upd.ok) {
        this.treeCache = null;
        return { commitSha: commit.sha };
      }
      lastErr = new Error(`GitHub ${upd.status} ao atualizar a branch`);
      if (upd.status !== 422 && upd.status !== 409) break; // 422 = outro commit chegou antes: refaz
    }
    throw lastErr instanceof Error ? lastErr : new Error("Falha ao gravar no GitHub");
  }
}

let repo: Repository | null = null;
export function getRepository(): Repository {
  if (!repo) repo = githubConfigured() ? new GitHubRepository() : new LocalRepository();
  return repo;
}
