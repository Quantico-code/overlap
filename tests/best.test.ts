import { describe, expect, it } from "vitest";
import type { Person } from "../src/types";
import { statusFor } from "../src/lib/availability";
import { findBestTime } from "../src/lib/best";

const T0 = new Date("2026-01-15T12:00:00Z");

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: crypto.randomUUID(),
    name: "Test",
    city: "Test City",
    tz: "UTC",
    color: "#6E8BFF",
    work: { start: 540, end: 1020 },
    flexible: false,
    ...overrides,
  };
}

describe("findBestTime", () => {
  it("returns 10:00 when there are no people", () => {
    expect(findBestTime([], 60, T0)).toBe(600);
  });

  it("returns 10:00 for people who share the same workday", () => {
    const people = [person(), person(), person()];
    expect(findBestTime(people, 60, T0)).toBe(600);
    expect(findBestTime(people, 180, T0)).toBe(600);
    expect(statusFor(people[0], 600, 60, T0)).toBe("full");
  });

  it("finds the common work hours of two different schedules", () => {
    const people = [person(), person({ work: { start: 600, end: 1080 } })];
    expect(findBestTime(people, 60, T0)).toBe(600);
    expect(statusFor(people[0], 600, 60, T0)).toBe("full");
    expect(statusFor(people[1], 600, 60, T0)).toBe("full");
  });

  it("finds early UTC hours for a Tokyo team member", () => {
    const tokyo = person({ tz: "Asia/Tokyo" });
    expect(findBestTime([tokyo], 60, T0)).toBe(420);
    expect(statusFor(tokyo, 420, 60, T0)).toBe("full");
  });

  it("finds afternoon UTC hours for a New York team member in winter", () => {
    const newYork = person({ tz: "America/New_York" });
    expect(findBestTime([newYork], 60, T0)).toBe(840);
    expect(statusFor(newYork, 840, 60, T0)).toBe("full");
  });

  it("keeps the 10:00 default for a flexible team member", () => {
    const flexible = person({ flexible: true, work: { start: 0, end: 60 } });
    expect(findBestTime([flexible], 60, T0)).toBe(600);
    expect(findBestTime([flexible], 120, T0)).toBe(600);
  });
});
