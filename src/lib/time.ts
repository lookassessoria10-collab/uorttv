/**
 * Datas e horários no fuso da unidade (padrão America/Bahia, UTC-3 sem horário de verão).
 * Alguns navegadores de Smart TV não suportam Intl com timeZone: nesse caso usamos um deslocamento fixo.
 */

const FIXED_OFFSETS: Record<string, number> = {
  "America/Bahia": -180,
  "America/Sao_Paulo": -180,
  "America/Recife": -180,
  "America/Fortaleza": -180,
  "America/Maceio": -180,
  "America/Belem": -180,
  "America/Manaus": -240,
  "America/Cuiaba": -240,
  "America/Porto_Velho": -240,
  "America/Rio_Branco": -300,
  UTC: 0,
};

export interface ZonedParts {
  /** AAAA-MM-DD */
  date: string;
  /** 0 = domingo ... 6 = sábado */
  weekday: number;
  /** minutos desde 00:00 */
  minutes: number;
  hour: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n: number) => String(n).padStart(2, "0");

const formatterCache = new Map<string, Intl.DateTimeFormat | null>();

function getFormatter(tz: string): Intl.DateTimeFormat | null {
  if (formatterCache.has(tz)) return formatterCache.get(tz)!;
  let f: Intl.DateTimeFormat | null = null;
  try {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    });
    f.formatToParts(new Date());
  } catch {
    f = null;
  }
  formatterCache.set(tz, f);
  return f;
}

export function zonedParts(date: Date, tz = "America/Bahia"): ZonedParts {
  const f = getFormatter(tz);
  if (f) {
    try {
      const parts: Record<string, string> = {};
      for (const p of f.formatToParts(date)) parts[p.type] = p.value;
      const hour = Number(parts.hour) % 24;
      const minute = Number(parts.minute);
      return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        weekday: Math.max(0, WEEKDAYS.indexOf(parts.weekday)),
        minutes: hour * 60 + minute,
        hour,
      };
    } catch {
      /* cai no deslocamento fixo */
    }
  }
  const offset = FIXED_OFFSETS[tz] ?? -180;
  const shifted = new Date(date.getTime() + offset * 60_000);
  return {
    date: `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`,
    weekday: shifted.getUTCDay(),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
    hour: shifted.getUTCHours(),
  };
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Janela [start, end) em minutos; aceita janelas que atravessam a meia-noite. */
export function inWindow(minutes: number, start?: string, end?: string): boolean {
  if (!start || !end) return true;
  const s = timeToMinutes(start);
  const e = timeToMinutes(end);
  if (s === e) return true;
  return s < e ? minutes >= s && minutes < e : minutes >= s || minutes < e;
}

/** Soma dias a uma data AAAA-MM-DD. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatHour(t: string): string {
  const [h, m] = t.split(":");
  return m === "00" ? `${h}h` : `${h}h${m}`;
}

export function formatDateBR(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export function formatDateLong(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${d} de ${MONTHS[m - 1]}`;
}

export const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
