/**
 * Pré-carregamento de imagens com cache limitado (evita crescimento de memória em uso prolongado).
 * O resultado (ok/erro) fica memorizado; o objeto Image é descartado após decodificar.
 */
const MAX_ENTRIES = 80;
const results = new Map<string, Promise<boolean>>();

function isVideo(src: string) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src);
}

export function preloadImage(src: string, timeoutMs = 15000): Promise<boolean> {
  if (isVideo(src)) return Promise.resolve(true);
  const cached = results.get(src);
  if (cached) return cached;
  const p = new Promise<boolean>((resolve) => {
    if (typeof Image === "undefined") return resolve(true);
    let img: HTMLImageElement | null = new Image();
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (img) {
        img.onload = null;
        img.onerror = null;
      }
      img = null;
      if (!ok) results.delete(src); // permite nova tentativa depois
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    img.decoding = "async";
    img.onload = () => {
      const el = img;
      // A imagem já carregou: a decodificação antecipada é só uma otimização.
      // Alguns navegadores de TV nunca resolvem decode(); não esperamos mais que 2 s por ela.
      setTimeout(() => finish(true), 2000);
      if (el && typeof el.decode === "function") el.decode().then(() => finish(true), () => finish(true));
      else finish(true);
    };
    img.onerror = () => finish(false);
    img.src = src;
  });
  results.set(src, p);
  if (results.size > MAX_ENTRIES) {
    const first = results.keys().next().value;
    if (first !== undefined) results.delete(first);
  }
  return p;
}

export async function preloadAll(srcs: string[], timeoutMs?: number): Promise<boolean> {
  if (!srcs.length) return true;
  const r = await Promise.all(srcs.map((s) => preloadImage(s, timeoutMs)));
  return r.every(Boolean);
}

export function clearPreloadCache() {
  results.clear();
}
