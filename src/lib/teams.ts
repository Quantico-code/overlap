import type { Person } from "../types";
import { COLORS, TEAMS_KEY } from "./defaults";

export type Team = { id: string; name: string; people: Person[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePerson(value: unknown): Person | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.name !== "string" || typeof value.city !== "string") return null;
  if (typeof value.tz !== "string" || typeof value.color !== "string" || typeof value.flexible !== "boolean") return null;
  if (!isRecord(value.work)) return null;
  const { start, end } = value.work;
  if (typeof start !== "number" || typeof end !== "number") return null;
  if (start < 0 || end > 1440 || start >= end) return null;
  return {
    id: value.id,
    name: value.name,
    city: value.city,
    tz: value.tz,
    color: (COLORS as string[]).includes(value.color) ? value.color : COLORS[0],
    work: { start, end },
    flexible: value.flexible,
  };
}

function parseTeam(value: unknown): Team | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string") return null;
  if (!Array.isArray(value.people)) return null;
  const people: Person[] = [];
  for (const raw of value.people) {
    const person = parsePerson(raw);
    if (person) people.push(person);
  }
  return { id: value.id, name: value.name, people };
}

function copyTeam(team: Team): Team {
  return {
    id: team.id,
    name: team.name,
    people: team.people.map((p) => ({ ...p, work: { ...p.work } })),
  };
}

export function listTeams(): Team[] {
  try {
    const raw = localStorage.getItem(TEAMS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const teams: Team[] = [];
    for (const item of parsed) {
      const team = parseTeam(item);
      if (team) teams.push(team);
    }
    return teams.slice(0, 10).map(copyTeam);
  } catch {
    return [];
  }
}

function writeTeams(teams: Team[]): void {
  try {
    localStorage.setItem(TEAMS_KEY, JSON.stringify(teams));
  } catch {
    // Storage can be full or blocked; the in-memory return value is still valid.
  }
}

export function saveTeam(name: string, people: Person[]): Team {
  const trimmed = name.trim() || "Team";
  const team: Team = {
    id: crypto.randomUUID(),
    name: trimmed,
    people: people.map((p) => ({ ...p, work: { ...p.work } })),
  };
  const next = [team, ...listTeams().filter((t) => t.name !== trimmed)].slice(0, 10);
  writeTeams(next);
  return copyTeam(team);
}

export function deleteTeam(id: string): void {
  const next = listTeams().filter((t) => t.id !== id);
  writeTeams(next);
}
