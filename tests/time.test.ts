import { describe, expect, it } from "vitest";
import type { Person } from "../src/types";
import {
  DAY,
  clockAt,
  hm,
  hmRange,
  localWorkToMyWindow,
  mod,
  myTz,
  shiftMinutes,
  tzOffset,
  workToMyDay,
} from "../src/lib/time";

const WINTER = new Date("2026-01-15T12:00:00Z");
const SUMMER = new Date("2026-07-15T12:00:00Z");

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: "p1",
    name: "Test",
    city: "Test City",
    tz: "UTC",
    color: "#6E8BFF",
    work: { start: 540, end: 1020 },
    flexible: false,
    ...overrides,
  };
}

describe("timezone math", () => {
  it("uses a UTC base timezone in tests", () => {
    expect(myTz()).toBe("UTC");
    expect(tzOffset("UTC", WINTER)).toBe(0);
  });

  it("wraps negative and oversized minutes into the day", () => {
    expect(DAY).toBe(1440);
    expect(mod(-1)).toBe(1439);
    expect(mod(1440)).toBe(0);
    expect(mod(-480)).toBe(960);
    expect(hm(0)).toBe("00:00");
    expect(hm(545)).toBe("09:05");
    expect(hm(1440)).toBe("00:00");
    expect(hmRange(600, 690)).toBe("10:00–11:30");
  });

  it("reads whole-hour, half-hour and 45-minute UTC offsets", () => {
    expect(tzOffset("Asia/Tokyo", WINTER)).toBe(540);
    expect(tzOffset("Asia/Kolkata", WINTER)).toBe(330);
    expect(tzOffset("Asia/Kathmandu", WINTER)).toBe(345);
    expect(tzOffset("America/Los_Angeles", WINTER)).toBe(-480);
  });

  it("applies daylight saving offsets", () => {
    expect(tzOffset("America/New_York", WINTER)).toBe(-300);
    expect(tzOffset("America/New_York", SUMMER)).toBe(-240);
    expect(tzOffset("Europe/Berlin", WINTER)).toBe(60);
    expect(tzOffset("Europe/Berlin", SUMMER)).toBe(120);
  });

  it("computes the shift from my timezone", () => {
    expect(shiftMinutes("Asia/Tokyo", WINTER)).toBe(540);
    expect(shiftMinutes("America/Los_Angeles", WINTER)).toBe(-480);
    expect(shiftMinutes("Europe/Berlin", WINTER)).toBe(60);
  });

  it("places a workday on my day strip and wraps past midnight", () => {
    expect(workToMyDay(person(), WINTER)).toEqual([{ from: 540, to: 1020 }]);
    expect(workToMyDay(person({ tz: "Asia/Tokyo" }), WINTER)).toEqual([{ from: 0, to: 480 }]);
    expect(workToMyDay(person({ tz: "Europe/Berlin" }), WINTER)).toEqual([{ from: 480, to: 960 }]);
    expect(workToMyDay(person({ tz: "America/Los_Angeles" }), WINTER)).toEqual([
      { from: 1020, to: 1440 },
      { from: 0, to: 60 },
    ]);
  });

  it("reads the clock and day shift for another city", () => {
    expect(clockAt("UTC", 600)).toBe("10:00");
    expect(clockAt("Asia/Tokyo", 0)).toBe("09:00");
    expect(clockAt("Asia/Tokyo", 900)).toBe("00:00");

    const tokyo = person({ tz: "Asia/Tokyo" });
    expect(localWorkToMyWindow(tokyo, 0, 60)).toMatchObject({
      startLabel: "09:00",
      endLabel: "10:00",
      shift: "",
      overlaps: 60,
    });
    expect(localWorkToMyWindow(tokyo, 900, 60)).toMatchObject({
      startLabel: "00:00",
      endLabel: "01:00",
      shift: " +1",
      overlaps: 0,
    });
  });
});
