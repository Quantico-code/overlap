import type { Reply, Segment } from "../types";
import { DAY, mod } from "./time";

function windowSegments(reply: Reply): Segment[] {
  const s = mod(reply.start);
  const e = s + reply.duration;
  if (e <= DAY) return [{ from: s, to: e }];
  return [
    { from: s, to: DAY },
    { from: 0, to: e - DAY },
  ];
}

function mergeSegments(segments: Segment[]): Segment[] {
  if (segments.length <= 1) return segments;
  const sorted = [...segments].sort((a, b) => a.from - b.from || a.to - b.to);
  const merged: Segment[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i += 1) {
    const current = sorted[i];
    const last = merged[merged.length - 1];
    if (current.from <= last.to) {
      last.to = Math.max(last.to, current.to);
    } else {
      merged.push({ ...current });
    }
  }
  return merged;
}

export function commonWindow(replies: Reply[]): { start: number; duration: number } | null {
  if (replies.length === 0) return null;
  const first = replies[0];
  const firstStart = mod(first.start);
  if (replies.length === 1) return { start: firstStart, duration: first.duration };

  let segments = windowSegments(first);

  for (let i = 1; i < replies.length; i += 1) {
    const win = windowSegments(replies[i]);
    const remaining: Segment[] = [];
    for (const seg of segments) {
      for (const part of win) {
        const from = Math.max(seg.from, part.from);
        const to = Math.min(seg.to, part.to);
        if (to > from) remaining.push({ from, to });
      }
    }
    segments = mergeSegments(remaining);
    if (segments.length === 0) return null;
  }

  let best = segments[0];
  for (const seg of segments) {
    if (seg.to - seg.from > best.to - best.from) best = seg;
  }
  const duration = best.to - best.from;
  if (duration < 15) return null;
  return { start: best.from, duration };
}
