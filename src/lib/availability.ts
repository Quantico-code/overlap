import type { Availability, Person, Segment } from "../types";
import { DAY, mod, shiftMinutes, workToMyDay } from "./time";

export function overlapMinutes(segments: Segment[], start: number, duration: number): number {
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
    for (const b of segments) {
      total += Math.max(0, Math.min(a.to, b.to) - Math.max(a.from, b.from));
    }
  }
  return total;
}

export function statusFor(person: Person, start: number, duration: number, t0: Date): Availability {
  if (person.flexible) return "full";
  const over = overlapMinutes(workToMyDay(person, t0), start, duration);
  if (over >= duration) return "full";
  if (over > 0) return "partial";
  return "none";
}

function mapLocalInterval(from: number, to: number, m_p: number): Segment[] {
  const len = to - from;
  if (len <= 0) return [];
  const a = mod(from + m_p);
  if (a + len <= DAY) return [{ from: a, to: a + len }];
  return [
    { from: a, to: DAY },
    { from: 0, to: a + len - DAY },
  ];
}

export function sleepMinutes(person: Person, start: number, duration: number, t0: Date): number {
  if (person.flexible) return 0;
  const m_p = mod(-shiftMinutes(person.tz, t0));
  const night: Segment[] = [
    ...mapLocalInterval(person.work.end, DAY, m_p),
    ...mapLocalInterval(0, person.work.start, m_p),
  ];
  return overlapMinutes(night, start, duration);
}

export function scoreOf(
  people: Person[],
  start: number,
  duration: number,
  t0: Date,
): { full: number; partial: number; none: number; total: number } {
  let full = 0;
  let partial = 0;
  let none = 0;
  for (const person of people) {
    const status = statusFor(person, start, duration, t0);
    if (status === "full") full += 1;
    else if (status === "partial") partial += 1;
    else none += 1;
  }
  return { full, partial, none, total: people.length };
}
