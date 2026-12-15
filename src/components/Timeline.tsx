import { useRef } from "react";
import type { CSSProperties, MouseEvent } from "react";
import type { AppState, Reply } from "../types";
import { DAY, mod } from "../lib/time";
import { zoneLabel } from "../lib/cities";
import { myDateLabel, myTz } from "../lib/time";
import { DurationChips } from "./DurationChips";
import { PersonRow } from "./PersonRow";
import { MeetingWindow } from "./MeetingWindow";
import { ScoreBar } from "./ScoreBar";
import { Icon } from "./CopyButton";

type TimelineProps = {
  state: AppState;
  replies: Reply[];
  t0: Date;
  now: Date;
  replyMode: boolean;
  onDurationChange: (duration: number) => void;
  onWindowChange: (start: number, duration: number) => void;
  onFindBest: (source?: { x: number; y: number }) => void;
  onSendReply: () => void;
  onToast: (text: string) => void;
  onAddToCalendar: () => void;
};

const BANDS = [
  { from: 0, to: 6, background: "#0E1322" },
  { from: 6, to: 8, background: "linear-gradient(180deg, #171425 0%, #23203A 100%)" },
  { from: 8, to: 18, background: "#16203A" },
  { from: 18, to: 21, background: "linear-gradient(180deg, #261D2C 0%, #161426 100%)" },
  { from: 21, to: 24, background: "#0E1322" },
];

export function Timeline({
  state,
  replies,
  t0,
  now,
  replyMode,
  onDurationChange,
  onWindowChange,
  onFindBest,
  onSendReply,
  onToast,
  onAddToCalendar,
}: TimelineProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const { people, start, duration } = state;

  const nowMin = (now.getTime() - t0.getTime()) / 60000;
  const showNow = nowMin >= 0 && nowMin < DAY;

  const handleTrackClick = (event: MouseEvent<HTMLDivElement>) => {
    const layer = trackRef.current;
    if (!layer) return;
    const rect = layer.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = event.clientX - rect.left;
    if (x < 0 || x > rect.width) return;
    const clickedMin = (x / rect.width) * DAY;
    const nextStart = mod(Math.round((clickedMin - duration / 2) / 15) * 15);
    onWindowChange(nextStart, duration);
  };

  return (
    <section className="tl-card reveal" style={{ animationDelay: "60ms" }} aria-label="Day timeline">
      <div className="tl-head">
        <div className="w-full min-w-0 sm:w-auto">
          <h2 className="tl-title">Your day · {myDateLabel()}</h2>
          <div className="tl-sub">{zoneLabel(myTz())}</div>
        </div>
        <div className="tl-controls">
          <div className="chips-scroll no-scrollbar">
            <DurationChips value={duration} onChange={onDurationChange} />
          </div>
          {replyMode ? (
            <button type="button" className="btn-lime shrink-0" onClick={onSendReply}>
              <Icon name="arrow-right" size={12} />
              Send my reply
            </button>
          ) : (
            <button
              type="button"
              className="btn-lime shrink-0"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                onFindBest({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
              }}
            >
              <Icon name="sparkle" size={12} />
              Find best time
            </button>
          )}
        </div>
      </div>

      <div className="tl-wrap">
        <div className="tl-ruler" aria-hidden="true">
          <div className="ruler-box">
            {Array.from({ length: 8 }, (_, index) => index * 3).map((hour) => {
              const style: CSSProperties =
                hour === 0
                  ? { left: 0 }
                  : hour === 21
                    ? { left: `${(hour / 24) * 100}%`, transform: "translateX(-100%)" }
                    : { left: `${(hour / 24) * 100}%`, transform: "translateX(-50%)" };
              return (
                <span key={`label-${hour}`} className="ruler-label" style={style}>
                  {String(hour).padStart(2, "0")}
                </span>
              );
            })}
            {Array.from({ length: 24 }, (_, hour) => (
              <span
                key={`tick-${hour}`}
                className={`ruler-tick${hour % 3 === 0 ? " major" : ""}`}
                style={{ left: `${(hour / 24) * 100}%` }}
              />
            ))}
          </div>
        </div>

        <div className="tl-bands" aria-hidden="true">
          {BANDS.map((band) => (
            <div
              key={`${band.from}-${band.to}`}
              className="band"
              style={{
                left: `${(band.from / 24) * 100}%`,
                width: `${((band.to - band.from) / 24) * 100}%`,
                background: band.background,
              }}
            />
          ))}
        </div>

        <div className="tl-rows">
          {people.length === 0 ? (
            <div className="empty-state">Add someone to see their day.</div>
          ) : (
            people.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                now={now}
                t0={t0}
                start={start}
                duration={duration}
                onTrackClick={handleTrackClick}
              />
            ))
          )}
        </div>

        <div className="tl-overlay" ref={trackRef}>
          {showNow && (
            <div className="now-line" style={{ left: `${(nowMin / DAY) * 100}%` }}>
              <span className="now-dot" />
              <span className="now-label">now</span>
            </div>
          )}
          <MeetingWindow start={start} duration={duration} trackRef={trackRef} onChange={onWindowChange} />
        </div>
      </div>

      <ScoreBar
        state={state}
        t0={t0}
        replies={replies}
        onToast={onToast}
        onAddToCalendar={onAddToCalendar}
      />
    </section>
  );
}
