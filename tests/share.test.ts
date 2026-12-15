import { describe, expect, it } from "vitest";
import type { Person, UrlState } from "../src/types";
import { COLORS } from "../src/lib/defaults";
import { decodeState, encodeState, shareUrl } from "../src/lib/share";

type RawPerson = [string, string, string, number, number, number, string];

const ADA: RawPerson = ["Ada", "New York", "America/New_York", 540, 1020, 0, COLORS[0]];
const KENJI: RawPerson = ["Kenji", "Tokyo", "Asia/Tokyo", 540, 1020, 1, COLORS[1]];

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: "p1",
    name: "Ada",
    city: "New York",
    tz: "America/New_York",
    color: COLORS[0],
    work: { start: 540, end: 1020 },
    flexible: false,
    ...overrides,
  };
}

function rawToken(payload: unknown): string {
  return btoa(encodeURIComponent(JSON.stringify(payload)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

const WS: UrlState = {
  state: {
    start: 600,
    duration: 60,
    people: [
      person(),
      person({
        id: "p2",
        name: "Kenji",
        city: "Tokyo",
        tz: "Asia/Tokyo",
        color: COLORS[1],
        flexible: true,
      }),
    ],
  },
  replies: [{ name: "Sam", start: 630, duration: 45 }],
  ask: true,
};

describe("share links", () => {
  it("round-trips state, replies and the ask flag", () => {
    const token = encodeState(WS);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);

    for (const hash of [`#s=${token}`, token]) {
      const decoded = decodeState(hash);
      expect(decoded).not.toBeNull();
      expect(decoded!.state.start).toBe(600);
      expect(decoded!.state.duration).toBe(60);
      expect(decoded!.state.people).toHaveLength(2);
      expect(decoded!.state.people[0]).toMatchObject({
        name: "Ada",
        city: "New York",
        tz: "America/New_York",
        color: COLORS[0],
        work: { start: 540, end: 1020 },
        flexible: false,
      });
      expect(decoded!.state.people[1]).toMatchObject({
        name: "Kenji",
        city: "Tokyo",
        tz: "Asia/Tokyo",
        color: COLORS[1],
        work: { start: 540, end: 1020 },
        flexible: true,
      });
      expect(decoded!.state.people[0].id).not.toBe(decoded!.state.people[1].id);
      expect(decoded!.replies).toEqual(WS.replies);
      expect(decoded!.ask).toBe(true);
    }
  });

  it("keeps a plan link with no replies and ask false", () => {
    const decoded = decodeState(`#s=${encodeState({ ...WS, replies: [], ask: false })}`)!;
    expect(decoded.replies).toEqual([]);
    expect(decoded.ask).toBe(false);
  });

  it("builds a link from the current page", () => {
    expect(shareUrl(WS)).toBe(`https://overlap.test/overlap/#s=${encodeState(WS)}`);
  });

  it("rounds start and duration to 15 minutes and drops bad entries", () => {
    const token = rawToken({
      v: 2,
      s: 607,
      d: 52,
      p: [
        ADA,
        ["Bad zone", "X", "Mars/Olympus", 540, 1020, 0, COLORS[0]],
        ["Bad hours", "X", "UTC", 1020, 540, 0, COLORS[0]],
        "junk",
      ],
      q: [
        [" Sam ", 630, 45],
        ["", 600, 30],
        ["Bad time", 1500, 30],
        ["Bad length", 600, 10],
      ],
      a: 1,
    });

    const decoded = decodeState(`#s=${token}`)!;
    expect(decoded.state.start).toBe(600);
    expect(decoded.state.duration).toBe(45);
    expect(decoded.state.people).toHaveLength(1);
    expect(decoded.state.people[0].name).toBe("Ada");
    expect(decoded.replies).toEqual([{ name: "Sam", start: 630, duration: 45 }]);
    expect(decoded.ask).toBe(true);
  });

  it("uses a default color for an unknown color", () => {
    const token = rawToken({ v: 2, s: 600, d: 60, p: [["Ada", "X", "UTC", 540, 1020, 0, "#123456"]] });
    const decoded = decodeState(`#s=${token}`)!;
    expect(decoded.state.people[0].color).toBe(COLORS[0]);
  });

  it("caps replies at 12", () => {
    const q = Array.from({ length: 14 }, (_, i) => [`R${i}`, 600, 30]);
    const token = rawToken({ v: 2, s: 600, d: 60, p: [ADA], q, a: 1 });
    const decoded = decodeState(`#s=${token}`)!;
    expect(decoded.replies).toHaveLength(12);
    expect(decoded.replies[11].name).toBe("R11");
  });

  it("reads version 1 links and ignores replies and ask", () => {
    const token = rawToken({ v: 1, s: 540, d: 30, p: [ADA, KENJI], q: [["Sam", 600, 30]], a: 1 });
    const decoded = decodeState(`#s=${token}`)!;
    expect(decoded.state.start).toBe(540);
    expect(decoded.state.duration).toBe(30);
    expect(decoded.state.people).toHaveLength(2);
    expect(decoded.replies).toEqual([]);
    expect(decoded.ask).toBe(false);
  });

  it.each([
    ["empty", ""],
    ["bad base64", "#s=%%%"],
    ["wrong version", rawToken({ v: 3, s: 600, d: 60, p: [ADA] })],
    ["start out of range", rawToken({ v: 2, s: 1440, d: 60, p: [ADA] })],
    ["duration too short", rawToken({ v: 2, s: 600, d: 10, p: [ADA] })],
    ["people not a list", rawToken({ v: 2, s: 600, d: 60, p: "nope" })],
    ["too many people", rawToken({ v: 2, s: 600, d: 60, p: Array.from({ length: 13 }, () => ADA) })],
  ])("rejects %s", (_label, hash) => {
    expect(decodeState(hash)).toBeNull();
  });
});
