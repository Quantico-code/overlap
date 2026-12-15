import { describe, expect, it } from "vitest";
import type { Reply } from "../src/types";
import { commonWindow } from "../src/lib/replies";

function reply(name: string, start: number, duration: number): Reply {
  return { name, start, duration };
}

describe("commonWindow", () => {
  it("returns null with no replies", () => {
    expect(commonWindow([])).toBeNull();
  });

  it("returns the window of one reply", () => {
    expect(commonWindow([reply("Ada", 600, 60)])).toEqual({ start: 600, duration: 60 });
    expect(commonWindow([reply("Ada", 1440 + 30, 45)])).toEqual({ start: 30, duration: 45 });
  });

  it("finds the overlapping window of two replies", () => {
    expect(commonWindow([reply("Ada", 540, 120), reply("Sam", 600, 120)])).toEqual({
      start: 600,
      duration: 60,
    });
  });

  it("intersects windows across midnight", () => {
    expect(commonWindow([reply("Ada", 1380, 120), reply("Sam", 0, 120)])).toEqual({
      start: 0,
      duration: 60,
    });
    expect(commonWindow([reply("Ada", 1380, 90), reply("Sam", 0, 60)])).toEqual({
      start: 0,
      duration: 30,
    });
  });

  it("returns null when replies do not overlap", () => {
    expect(commonWindow([reply("Ada", 540, 60), reply("Sam", 720, 60)])).toBeNull();
  });

  it("returns null when the overlap is under 15 minutes", () => {
    expect(commonWindow([reply("Ada", 540, 30), reply("Sam", 560, 30)])).toBeNull();
    expect(commonWindow([reply("Ada", 540, 30), reply("Sam", 555, 30)])).toEqual({
      start: 555,
      duration: 15,
    });
  });

  it("uses three replies and picks the longest shared piece", () => {
    expect(
      commonWindow([reply("Ada", 1380, 180), reply("Sam", 1380, 150), reply("Lee", 1380, 180)]),
    ).toEqual({ start: 0, duration: 90 });
    expect(
      commonWindow([reply("Ada", 540, 120), reply("Sam", 600, 120), reply("Lee", 630, 30)]),
    ).toEqual({ start: 630, duration: 30 });
  });
});
