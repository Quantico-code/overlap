import { describe, expect, it, vi } from "vitest";
import type { Person } from "../src/types";
import { COLORS, TEAMS_KEY } from "../src/lib/defaults";
import { deleteTeam, listTeams, saveTeam } from "../src/lib/teams";

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: "p1",
    name: "You",
    city: "New York",
    tz: "America/New_York",
    color: COLORS[0],
    work: { start: 540, end: 1020 },
    flexible: false,
    ...overrides,
  };
}

describe("saved teams", () => {
  it("saves a team, trims its name and lists it", () => {
    const saved = saveTeam("  Team A  ", [person(), person({ id: "p2", name: "Alex", color: COLORS[1] })]);
    expect(saved.name).toBe("Team A");
    expect(saved.id).toMatch(/^[0-9a-f-]{36}$/);

    const teams = listTeams();
    expect(teams).toHaveLength(1);
    expect(teams[0]).toEqual(saved);
    expect(JSON.parse(localStorage.getItem(TEAMS_KEY)!)).toHaveLength(1);
  });

  it("uses a fallback name for an empty name", () => {
    expect(saveTeam("   ", [person()]).name).toBe("Team");
  });

  it("copies people and work hours so later changes do not leak", () => {
    const original = person();
    const saved = saveTeam("Team A", [original]);

    original.name = "Changed";
    original.work.start = 0;
    saved.people[0].work.end = 1440;
    saved.people[0].name = "Changed again";

    expect(listTeams()[0].people[0]).toMatchObject({
      name: "You",
      work: { start: 540, end: 1020 },
    });
  });

  it("replaces a team with the same name and puts it first", () => {
    const first = saveTeam("A", [person()]);
    saveTeam("B", [person()]);
    expect(listTeams().map((team) => team.name)).toEqual(["B", "A"]);

    const replaced = saveTeam("A", [person({ name: "Alex" })]);
    expect(replaced.id).not.toBe(first.id);
    expect(listTeams().map((team) => team.name)).toEqual(["A", "B"]);
    expect(listTeams()[0].people[0].name).toBe("Alex");
    expect(listTeams()).toHaveLength(2);
  });

  it("keeps only the 10 newest teams", () => {
    for (let i = 0; i < 11; i += 1) saveTeam(`Team ${i}`, [person()]);
    const names = listTeams().map((team) => team.name);
    expect(names).toHaveLength(10);
    expect(names[0]).toBe("Team 10");
    expect(names[9]).toBe("Team 1");
    expect(names).not.toContain("Team 0");
  });

  it("deletes a team by id", () => {
    const a = saveTeam("A", [person()]);
    const b = saveTeam("B", [person()]);
    deleteTeam(a.id);
    expect(listTeams().map((team) => team.id)).toEqual([b.id]);
    expect(() => deleteTeam("missing")).not.toThrow();
  });

  it("ignores broken stored data and skips invalid people", () => {
    localStorage.setItem(TEAMS_KEY, "{not json");
    expect(listTeams()).toEqual([]);

    localStorage.setItem(TEAMS_KEY, JSON.stringify({ teams: [] }));
    expect(listTeams()).toEqual([]);

    localStorage.setItem(
      TEAMS_KEY,
      JSON.stringify([
        {
          id: "t1",
          name: "Good",
          people: [
            { ...person(), color: "#123456" },
            { ...person(), id: "bad-hours", work: { start: 1020, end: 540 } },
            null,
          ],
        },
        { id: "t2", name: "No people list", people: "nope" },
        { id: 3, name: "Bad id", people: [] },
      ]),
    );

    const teams = listTeams();
    expect(teams).toHaveLength(1);
    expect(teams[0]).toMatchObject({ id: "t1", name: "Good" });
    expect(teams[0].people).toHaveLength(1);
    expect(teams[0].people[0].color).toBe(COLORS[0]);
  });

  it("still returns the new team when storage cannot be written", () => {
    const spy = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("storage full");
    });
    try {
      const saved = saveTeam("Team A", [person()]);
      expect(saved.name).toBe("Team A");
      expect(saved.people).toHaveLength(1);
    } finally {
      spy.mockRestore();
    }
  });
});
