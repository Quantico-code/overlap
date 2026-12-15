import type { AppState, Person } from "../types";
import { findBestTime } from "./best";
import { zoneLabel } from "./cities";
import { localMidnight, myTz } from "./time";

export const COLORS = [
  "#6E8BFF",
  "#5BE49B",
  "#FFB86B",
  "#FF6B8A",
  "#B58CFF",
  "#5AD1E6",
  "#F2D16B",
  "#FF9E6B",
];

export const DURATIONS = [30, 45, 60, 90, 120, 180];

export const WORK_PRESETS = [
  { label: "9–5", start: 540, end: 1020 },
  { label: "8–4", start: 480, end: 960 },
  { label: "10–6", start: 600, end: 1080 },
  { label: "Early", start: 420, end: 900 },
  { label: "Late", start: 660, end: 1140 },
];

export function defaultState(): AppState {
  const mine = myTz();
  const t0 = localMidnight();
  const me: Person = {
    id: crypto.randomUUID(),
    name: "You",
    city: zoneLabel(mine),
    tz: mine,
    color: COLORS[0],
    work: { start: 540, end: 1020 },
    flexible: false,
  };

  const samples: Person[] = [
    {
      id: crypto.randomUUID(),
      name: "Alex",
      city: "San Francisco",
      tz: "America/Los_Angeles",
      color: COLORS[1],
      work: { start: 540, end: 1020 },
      flexible: false,
    },
    {
      id: crypto.randomUUID(),
      name: "Priya",
      city: "Berlin",
      tz: "Europe/Berlin",
      color: COLORS[2],
      work: { start: 540, end: 1020 },
      flexible: false,
    },
    {
      id: crypto.randomUUID(),
      name: "Kenji",
      city: "Tokyo",
      tz: "Asia/Tokyo",
      color: COLORS[3],
      work: { start: 540, end: 1020 },
      flexible: false,
    },
  ].filter((p) => p.tz !== mine);

  const people = [me, ...samples];
  return {
    people,
    duration: 60,
    start: findBestTime(people, 60, t0),
  };
}

export const STORAGE_KEY = "overlap:v1";
export const TEAMS_KEY = "overlap:teams";
