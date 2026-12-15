import type { AppState } from "../types";
import { instant } from "./time";
import { summaryText } from "./format";

export function toIcsUtc(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    String(d.getUTCFullYear()).padStart(4, "0") +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
}

export function escapeIcs(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\r?\n/g, "\\n");
}

export function buildIcs(state: AppState, t0: Date): string {
  const names = state.people.map((p) => p.name).join(", ");
  const summary = escapeIcs(("Meeting: " + names).slice(0, 120));
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Overlap//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@overlap",
    "DTSTAMP:" + toIcsUtc(new Date()),
    "DTSTART:" + toIcsUtc(instant(state.start)),
    "DTEND:" + toIcsUtc(instant(state.start + state.duration)),
    "SUMMARY:" + summary,
    "DESCRIPTION:" + escapeIcs(summaryText(state, t0)),
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Meeting in 15 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}
