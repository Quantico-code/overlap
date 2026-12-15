import type { Person, Segment } from '../types'
import { missedMinutes } from './availability'
import { instant, minute } from './time'

export function findBestTime(people: Person[], duration: number, day: Segment): number {
  const morning = instant(day.from)
  morning.setHours(10, 0, 0, 0)
  let high = -Infinity, best = day.from
  for (let start = day.from; start < day.to; start += 15) {
    let score = -0.02 * Math.abs(start - minute(morning))
    for (const person of people) {
      const missed = missedMinutes(person, start, duration, day)
      score += missed === 0 ? 10000 : -1000 - 50 * missed
    }
    if (score > high) { high = score; best = start }
  }
  return best
}
