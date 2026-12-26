// 日付は、時差でずれないよう `2026-12-26` の形の文字で扱う。計算の間だけ UTC の Date にする

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (date: Date) => {
  // 年が 4 桁に収まらないと形が変わるので、端で止める（終わりの無い日付に 9999-12-31 を使うアプリがある）
  if (date.getUTCFullYear() > 9999) return '9999-12-31';
  if (date.getUTCFullYear() < 1) return '0001-01-01';
  return date.toISOString().slice(0, 10);
};
const daysInMonth = (date: Date) => {
  const last = new Date(date);
  last.setUTCMonth(date.getUTCMonth() + 1, 0);
  return last.getUTCDate();
};

export const weekday = (iso: string) => toDate(iso).getUTCDay();

export function addDays(iso: string, days: number) {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** 移った先に同じ日が無ければ、その月の最後の日にする（1/31 の次の月は 2/28） */
export function addMonths(iso: string, months: number) {
  const date = toDate(iso);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + months, 1);
  date.setUTCDate(Math.min(day, daysInMonth(date)));
  return toIso(date);
}

export const inRange = (iso: string, min?: string, max?: string) =>
  (!min || iso >= min) && (!max || iso <= max);
export const clamp = (iso: string, min?: string, max?: string) =>
  min && iso < min ? min : max && iso > max ? max : iso;

/** 使う人のいる場所での今日 */
export function today() {
  const now = new Date();
  return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

/** その月の日を、週ごとに並べる。ほかの月の所は `null` */
export function weeksOfMonth(iso: string, weekStartsOn: 0 | 1) {
  const first = `${iso.slice(0, 8)}01`;
  const blanks = (weekday(first) - weekStartsOn + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: blanks }, () => null);
  for (let i = 1; i <= daysInMonth(toDate(first)); i++)
    cells.push(first.slice(0, 8) + String(i).padStart(2, '0'));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** 打った文字を日付にする。`2026/1/2`・`2026-01-02`・`20260102`（全角も）を受ける。無い日付は `null` */
export function parseDate(text: string) {
  const match = /^(\d{4})(?:([/-])(\d{1,2})\2(\d{1,2})|(\d{2})(\d{2}))$/.exec(
    text.normalize('NFKC').trim(),
  );
  if (!match) return null;
  const [year, month, day] = [match[1]!, match[3] ?? match[5]!, match[4] ?? match[6]!];
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const date = toDate(iso);
  return !Number.isNaN(date.getTime()) && toIso(date) === iso ? iso : null;
}

export const formatDate = (iso: string) => iso.replaceAll('-', '/');
