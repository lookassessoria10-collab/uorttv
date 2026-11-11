export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function uid(prefix = ""): string {
  const rnd =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return prefix ? `${slugify(prefix).slice(0, 40)}-${rnd}` : rnd;
}

/** Nome livre de colisão a partir de um texto. */
export function uniqueId(base: string, taken: Iterable<string>): string {
  const set = new Set(taken);
  const root = slugify(base) || "item";
  if (!set.has(root)) return root;
  for (let i = 2; i < 1000; i++) if (!set.has(`${root}-${i}`)) return `${root}-${i}`;
  return uid(root);
}

export function clone<T>(v: T): T {
  return typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v));
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDateTime(iso: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Bahia",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** Divide "texto com destaque" em [antes, destaque, depois] para títulos com trecho colorido. */
export function splitHighlight(title: string, highlight?: string): [string, string, string] {
  if (!highlight) return [title, "", ""];
  const i = title.toLowerCase().lastIndexOf(highlight.toLowerCase());
  if (i < 0) return [title, "", ""];
  return [title.slice(0, i), title.slice(i, i + highlight.length), title.slice(i + highlight.length)];
}

export function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
