import type { Person } from "../types";
import { DAY, mod, workToMyDay } from "./time";
import { overlapMinutes, sleepMinutes, statusFor } from "./availability";

function circularDistance(a: number, b: number): number {
  return Math.min(mod(a - b), mod(b - a));
}

export function findBestTime(people: Person[], duration: number, t0: Date): number {
  if (people.length === 0) return 600;

  let bestStart = 600;
  let bestScore = -Infinity;

  for (let start = 0; start <= DAY - 15; start += 15) {
    let fullCount = 0;
    let sleepCount = 0;
    let overlapLoss = 0;

    for (const person of people) {
      if (statusFor(person, start, duration, t0) === "full") fullCount += 1;
      if (!person.flexible && sleepMinutes(person, start, duration, t0) > 0) sleepCount += 1;
      const overlap = person.flexible
        ? duration
        : overlapMinutes(workToMyDay(person, t0), start, duration);
      overlapLoss += duration - overlap;
    }

    const score =
      10000 * fullCount -
      1000 * sleepCount -
      50 * overlapLoss -
      0.02 * circularDistance(start, 600);

    if (score > bestScore) {
      bestScore = score;
      bestStart = start;
    }
  }

  return bestStart;
}
