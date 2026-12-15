import type { Person, Segment } from "../types";

export const DAY = 1440;

export function mod(n: number, m = DAY): number {
  return ((n % m) + m) % m;
}

export function tzOffset(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);

  let y = 0;
  let mo = 0;
  let d = 0;
  let h = 0;
  let mi = 0;
  for (const part of parts) {
    if (part.type === "year") y = Number(part.value);
    else if (part.type === "month") mo = Number(part.value);
    else if (part.type === "day") d = Number(part.value);
    else if (part.type === "hour") h = Number(part.value);
    else if (part.type === "minute") mi = Number(part.value);
  }
  if (h === 24) h = 0;
  return Math.round((Date.UTC(y, mo - 1, d, h, mi) - at.getTime()) / 60000);
}

export function myTz(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function localMidnight(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function instant(min: number): Date {
  return new Date(localMidnight().getTime() + min * 60000);
}

function formatClock(tz: string, date: Date, withSeconds: boolean): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hourCycle: "h23",
  });
  const value = formatter.format(date);
  return value.startsWith("24:") ? "00:" + value.slice(3) : value;
}

export function clockAt(tz: string, min: number, withSeconds = false): string {
  return formatClock(tz, instant(min), withSeconds);
}

export function clockNow(tz: string, now: Date): string {
  return formatClock(tz, now, false);
}

export function dateLabelAt(tz: string, min: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(instant(min));
}

export function hm(min: number): string {
  const value = mod(min);
  const h = Math.floor(value / 60);
  const m = value % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

export function hmRange(start: number, end: number): string {
  return hm(start) + "–" + hm(end);
}

export function myDateLabel(): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(localMidnight());
}

export function myOffsetAt(t0: Date): number {
  return tzOffset(myTz(), t0);
}

const shiftCache = new Map<string, number>();

export function shiftMinutes(tz: string, t0: Date): number {
  const cached = shiftCache.get(tz);
  if (cached !== undefined) return cached;
  const shift = tzOffset(tz, t0) - myOffsetAt(t0);
  shiftCache.set(tz, shift);
  return shift;
}

export function workToMyDay(person: Person, t0: Date): Segment[] {
  const m_p = mod(-shiftMinutes(person.tz, t0));
  const a = mod(person.work.start + m_p);
  const len = person.work.end - person.work.start;
  if (a + len <= DAY) return [{ from: a, to: a + len }];
  return [
    { from: a, to: DAY },
    { from: 0, to: a + len - DAY },
  ];
}

function dateKey(tz: string, d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function localWorkToMyWindow(
  person: Person,
  start: number,
  duration: number,
): { startLabel: string; endLabel: string; shift: string; overlaps: number } {
  const t0 = localMidnight();
  const overlaps = person.flexible
    ? duration
    : (() => {
        const work = workToMyDay(person, t0);
        const s = mod(start);
        const e = s + duration;
        const win: Segment[] =
          e <= DAY
            ? [{ from: s, to: e }]
            : [
                { from: s, to: DAY },
                { from: 0, to: e - DAY },
              ];
        let total = 0;
        for (const a of win) {
          for (const b of work) {
            total += Math.max(0, Math.min(a.to, b.to) - Math.max(a.from, b.from));
          }
        }
        return total;
      })();

  const startLabel = clockAt(person.tz, start);
  const endLabel = clockAt(person.tz, start + duration);

  const startKey = dateKey(person.tz, instant(start));
  const baseKey = dateKey(person.tz, instant(0));
  let shift = "";
  if (startKey > baseKey) shift = " +1";
  else if (startKey < baseKey) shift = " −1";

  return { startLabel, endLabel, shift, overlaps };
}
