import { useEffect, useRef, useState } from "react";
import type { AppState, Reply } from "../types";
import { scoreOf } from "../lib/availability";
import { scoreWord } from "../lib/format";
import { summaryText } from "../lib/format";
import { shareUrl } from "../lib/share";
import { CopyButton, Icon } from "./CopyButton";

type ScoreBarProps = {
  state: AppState;
  t0: Date;
  replies: Reply[];
  onToast: (text: string) => void;
  onAddToCalendar: () => void;
};

const TONE_HEX: Record<string, string> = {
  perfect: "#5BE49B",
  good: "#FFB86B",
  tight: "#FFB86B",
  bad: "#FF6B8A",
  add: "#8B97B3",
};

export function ScoreBar({ state, t0, replies, onToast, onAddToCalendar }: ScoreBarProps) {
  const { full, partial, none, total } = scoreOf(state.people, state.start, state.duration, t0);
  const word = scoreWord(full, total);
  const isAdd = word.label === "Add someone";
  const toneHex = isAdd ? TONE_HEX.add : TONE_HEX[word.tone];

  const subline =
    word.label === "Perfect"
      ? "Everyone is at work."
      : word.tone === "good"
        ? `${full} of ${total} at work · ${none} asleep`
        : isAdd
          ? "Add someone to compare time zones."
          : word.tone === "tight"
            ? `${full} of ${total} at work`
            : "Someone will be up late. Try Find best time.";

  const [display, setDisplay] = useState(full);
  const displayRef = useRef(full);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = displayRef.current;
    const to = full;
    if (from === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      displayRef.current = to;
      setDisplay(to);
      return;
    }
    const started = performance.now();
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / 260);
      const ease = 1 - Math.pow(1 - t, 3);
      const value = Math.round(from + (to - from) * ease);
      displayRef.current = value;
      setDisplay(value);
      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        displayRef.current = to;
        setDisplay(to);
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [full, total]);

  const perfect = word.label === "Perfect";
  const prevPerfect = useRef(perfect);
  const [pulseId, setPulseId] = useState(0);
  const [flash, setFlash] = useState(false);
  const flashTimer = useRef<number | null>(null);

  useEffect(() => {
    if (perfect && !prevPerfect.current) {
      setPulseId((value) => value + 1);
      setFlash(true);
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => {
        setFlash(false);
        flashTimer.current = null;
      }, 300);
    }
    prevPerfect.current = perfect;
    return () => {
      if (flashTimer.current !== null) {
        window.clearTimeout(flashTimer.current);
        flashTimer.current = null;
      }
    };
  }, [perfect]);

  const okWidth = total > 0 ? Math.min(100, (full / total) * 100) : 0;
  const warnWidth = total > 0 ? Math.min(100, ((full + 0.5 * partial) / total) * 100) : 0;

  return (
    <div className="score-section">
      <div className="score-left">
        <div className="score-count-row">
          <div className="score-count">
            <span className={`score-big num${flash ? " flash" : ""}`}>{display}</span>
            <span className="score-total num">/ {total}</span>
          </div>
          <span
            key={pulseId}
            className={`score-pill${pulseId > 0 ? " poof" : ""}`}
            style={{ color: toneHex, backgroundColor: `${toneHex}1F` }}
          >
            {word.label}
          </span>
        </div>
        <div className="score-sub">{subline}</div>
        <div className="progress" aria-hidden="true">
          <div className="progress-warn" style={{ width: `${warnWidth}%` }} />
          <div className="progress-ok" style={{ width: `${okWidth}%` }} />
        </div>
      </div>

      <div className="score-right">
        <CopyButton
          text={() => shareUrl({ state, replies, ask: true })}
          label="Ask for replies"
          icon="chat"
          onCopied={() => onToast("Reply link copied. Send it to your team.")}
        />
        <CopyButton
          text={() => summaryText(state, t0)}
          label="Copy times"
          icon="copy"
          onCopied={() => onToast("Times copied")}
        />
        <CopyButton
          text={() => shareUrl({ state, replies, ask: false })}
          label="Copy link"
          icon="link"
          onCopied={() => onToast("Link copied")}
        />
        <button type="button" className="btn-ghost" onClick={onAddToCalendar}>
          <Icon name="calendar" size={14} />
          Add to calendar
        </button>
      </div>
    </div>
  );
}
