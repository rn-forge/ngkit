const pad = (n: number): string => String(n).padStart(2, '0');

/** Formats seconds as `m:ss.s`, or `h:mm:ss.s` when `long`, rounded to the nearest tenth. */
export function formatTime(seconds: number, long: boolean): string {
  const tenths = Math.round(seconds * 10);
  const s = (tenths % 600) / 10;
  const whole = Math.floor(tenths / 600);
  const secText = `${s < 10 ? '0' : ''}${s.toFixed(1)}`;
  if (!long) return `${whole}:${secText}`;
  return `${Math.floor(whole / 60)}:${pad(whole % 60)}:${secText}`;
}

const CLOCK = /^(?:(\d+):)?(\d+):(\d{2}(?:\.\d+)?)$/;
const BARE = /^\d+(?:\.\d+)?$/;

/**
 * Parses `h:mm:ss.s`, `m:ss.s` or bare seconds into seconds; `null` for anything else.
 */
export function parseTime(text: string): number | null {
  const t = text.trim();
  if (BARE.test(t)) return Number(t);
  const m = CLOCK.exec(t);
  if (!m) return null;
  const seconds = Number(m[3]);
  if (seconds >= 60) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + seconds;
}
