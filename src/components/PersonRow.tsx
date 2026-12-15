import type { MouseEvent } from "react";
import type { Person } from "../types";
import { statusFor } from "../lib/availability";
import { DAY, clockNow, localWorkToMyWindow, mod, workToMyDay } from "../lib/time";

type PersonRowProps = {
  person: Person;
  now: Date;
  t0: Date;
  start: number;
  duration: number;
  onTrackClick: (event: MouseEvent<HTMLDivElement>) => void;
};

export function PersonRow({ person, now, t0, start, duration, onTrackClick }: PersonRowProps) {
  const status = statusFor(person, start, duration, t0);
  const workSegments = person.flexible ? [] : workToMyDay(person, t0);
  const info = localWorkToMyWindow(person, start, duration);
  const badgeColor =
    status === "full" ? "var(--color-ok)" : status === "partial" ? "var(--color-warn)" : "var(--color-mute)";

  const winSegments: { from: number; to: number }[] = [];
  if (status !== "none" && !person.flexible) {
    const s = mod(start);
    const e = s + duration;
    if (e <= DAY) winSegments.push({ from: s, to: e });
    else {
      winSegments.push({ from: s, to: DAY }, { from: 0, to: e - DAY });
    }
  }

  const glows: { from: number; to: number }[] = [];
  if (status !== "none" && !person.flexible) {
    for (const work of workSegments) {
      for (const win of winSegments) {
        const from = Math.max(work.from, win.from);
        const to = Math.min(work.to, win.to);
        if (to > from) glows.push({ from, to });
      }
    }
  }

  return (
    <div className="person-row">
      <div className="person-info">
        <span className="person-dot-wrap">
          <span className="person-dot" style={{ background: person.color }} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="person-name">{person.name}</span>
            <span className="mob-only text-mute">·</span>
            <span className="mob-only truncate text-[12px] text-mute">{person.city}</span>
          </div>
          <div className="person-sub desk-only">
            {person.city} · <span className="num">{clockNow(person.tz, now)}</span>
          </div>
        </div>
      </div>

      <div className="person-badge num" style={{ color: badgeColor }}>
        {info.startLabel}
        {info.shift}
      </div>

      <div className="person-track-cell" onClick={onTrackClick}>
        <div className="person-track">
          {person.flexible ? (
            <div
              className="track-flex"
              style={{
                background: `repeating-linear-gradient(135deg, ${person.color}38 0 6px, transparent 6px 12px)`,
              }}
            />
          ) : (
            workSegments.map((seg, index) => (
              <div
                key={`w-${seg.from}-${seg.to}-${index}`}
                className="track-work"
                style={{
                  left: `${(seg.from / DAY) * 100}%`,
                  width: `${((seg.to - seg.from) / DAY) * 100}%`,
                  background: `${person.color}57`,
                  boxShadow: `inset 0 0 0 1px ${person.color}8C`,
                }}
              />
            ))
          )}
          {glows.map((seg, index) => (
            <div
              key={`g-${seg.from}-${seg.to}-${index}`}
              className="track-glow"
              style={{
                left: `${(seg.from / DAY) * 100}%`,
                width: `${((seg.to - seg.from) / DAY) * 100}%`,
                background: status === "partial" ? "rgba(255, 184, 107, 0.4)" : `${person.color}EB`,
                boxShadow:
                  status === "partial"
                    ? "0 0 18px rgba(255, 184, 107, 0.5)"
                    : `0 0 18px ${person.color}8C`,
                opacity: status === "partial" ? 0.9 : 1,
              }}
            />
          ))}
        </div>
        {person.flexible && <span className="track-anytime">any time</span>}
      </div>
    </div>
  );
}
