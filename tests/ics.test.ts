import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppState, Person } from "../src/types";
import { buildIcs, escapeIcs, toIcsUtc } from "../src/lib/ics";

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: "p1",
    name: "Ada",
    city: "New York",
    tz: "America/New_York",
    color: "#6E8BFF",
    work: { start: 540, end: 1020 },
    flexible: false,
    ...overrides,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-15T08:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ICS export", () => {
  it("formats a UTC timestamp", () => {
    expect(toIcsUtc(new Date("2026-12-15T09:05:07Z"))).toBe("20261215T090507Z");
    expect(toIcsUtc(new Date("2026-01-02T03:04:05Z"))).toBe("20260102T030405Z");
  });

  it("escapes commas, semicolons, backslashes and newlines", () => {
    expect(escapeIcs("a,b;c\\d\ne\r\nf")).toBe("a\\,b\\;c\\\\d\\ne\\nf");
    expect(escapeIcs("plain text")).toBe("plain text");
  });

  it("builds a complete event with the right UTC times and alarm", () => {
    const state: AppState = {
      people: [
        person({ name: "Ada, Inc.; Labs", city: "New York" }),
        person({ id: "p2", name: "Kenji", city: "Tokyo", tz: "Asia/Tokyo" }),
      ],
      start: 600,
      duration: 60,
    };
    const ics = buildIcs(state, new Date("2026-12-15T00:00:00Z"));
    const lines = ics.split("\r\n");

    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines[lines.length - 1]).toBe("END:VCALENDAR");
    expect(lines).toContain("VERSION:2.0");
    expect(lines).toContain("PRODID:-//Overlap//EN");
    expect(lines).toContain("CALSCALE:GREGORIAN");
    expect(lines).toContain("BEGIN:VEVENT");
    expect(lines).toContain("END:VEVENT");
    expect(lines).toContain("DTSTAMP:20261215T080000Z");
    expect(lines).toContain("DTSTART:20261215T100000Z");
    expect(lines).toContain("DTEND:20261215T110000Z");
    expect(lines).toContain("SUMMARY:Meeting: Ada\\, Inc.\\; Labs\\, Kenji");
    expect(lines).toContain("BEGIN:VALARM");
    expect(lines).toContain("END:VALARM");
    expect(lines).toContain("TRIGGER:-PT15M");
    expect(lines).toContain("ACTION:DISPLAY");
    expect(lines).toContain("DESCRIPTION:Meeting in 15 minutes");
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(ics.endsWith("END:VCALENDAR")).toBe(true);
  });

  it("writes a UUID UID and one escaped description line", () => {
    const state: AppState = {
      people: [person({ name: "Ada, Inc.; Labs", city: "New York" }), person({ id: "p2", name: "Kenji", city: "Tokyo", tz: "Asia/Tokyo" })],
      start: 600,
      duration: 60,
    };
    const ics = buildIcs(state, new Date("2026-12-15T00:00:00Z"));
    const lines = ics.split("\r\n");
    const uid = lines.find((line) => line.startsWith("UID:"))!;
    expect(uid).toMatch(/^UID:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@overlap$/);

    const desc = lines.find((line) => line.startsWith("DESCRIPTION:Meeting:"))!;
    expect(desc).toContain("Meeting: 10:00–11:00 (Tue 15 Dec\\, UTC)\\n1 hour\\n\\n");
    expect(desc).toContain("05:00 +1–06:00  Ada\\, Inc.\\; Labs · New York");
    expect(desc).toContain("Find a time that suits you: https://overlap.test/overlap/#s=");
    expect(desc).not.toContain("\\r");
  });

  it("caps the summary at 120 characters", () => {
    const state: AppState = {
      people: [person({ name: "A".repeat(250), city: "", tz: "UTC" })],
      start: 600,
      duration: 60,
    };
    const ics = buildIcs(state, new Date("2026-12-15T00:00:00Z"));
    const summary = ics.split("\r\n").find((line) => line.startsWith("SUMMARY:"))!;
    expect(summary).toBe(`SUMMARY:Meeting: ${"A".repeat(111)}`);
    expect(summary.length - "SUMMARY:".length).toBe(120);
  });
});
