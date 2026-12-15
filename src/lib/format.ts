import type { AppState } from "../types";
import { clockAt, hmRange, localWorkToMyWindow, myDateLabel, myTz } from "./time";
import { shareUrl } from "./share";

export function summaryText(state: AppState, t0: Date): string {
  void t0;
  const lines: string[] = [
    `Meeting: ${hmRange(state.start, state.start + state.duration)} (${myDateLabel()}, ${myTz()})`,
    durationLabel(state.duration),
    "",
    ...state.people.map((p) => {
      const info = localWorkToMyWindow(p, state.start, state.duration);
      return `${clockAt(p.tz, state.start)}${info.shift}–${clockAt(p.tz, state.start + state.duration)}  ${p.name}${p.city ? " · " + p.city : ""}`;
    }),
    "",
    `Find a time that suits you: ${shareUrl({ state, replies: [], ask: false })}`,
  ];
  return lines.join("\n");
}

export function durationLabel(d: number): string {
  if (d === 30) return "30 min";
  if (d === 45) return "45 min";
  if (d === 60) return "1 hour";
  if (d === 90) return "1.5 hours";
  if (d === 120) return "2 hours";
  if (d === 180) return "3 hours";
  return `${d} min`;
}

export function scoreWord(
  full: number,
  total: number,
): { label: string; tone: "perfect" | "good" | "tight" | "bad" } {
  if (total === 0) return { label: "Add someone", tone: "tight" };
  if (full === total) return { label: "Perfect", tone: "perfect" };
  if (full / total >= 0.75) return { label: "Good", tone: "good" };
  if (full / total >= 0.5) return { label: "Tight", tone: "tight" };
  return { label: "Awkward", tone: "bad" };
}

export function formatOffset(min: number): string {
  if (min === 0) return "same time as you";
  const sign = min > 0 ? "+" : "−";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (m === 0) return `${sign}${h}h`;
  if (m === 30) return `${sign}${h}.5h`;
  const decimal = Number((abs / 60).toFixed(2));
  return `${sign}${decimal}h`;
}

export function shortDuration(d: number): string {
  if (d < 60) return `${d}m`;
  if (d === 60) return "1h";
  if (d === 90) return "1.5h";
  if (d === 120) return "2h";
  if (d === 180) return "3h";
  return `${d}m`;
}
