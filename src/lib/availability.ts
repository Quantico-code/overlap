import type { Availability, Person, Segment } from '../types'
import { workSegments } from './time'

export function clip(segments: Segment[], range: Segment): Segment[] {
  return segments.map(s => ({ from: Math.max(range.from, s.from), to: Math.min(range.to, s.to) }))
    .filter(s => s.from < s.to)
}
export function missedMinutes(person: Person, start: number, duration: number, day: Segment): number {
  if (person.flexible) return 0
  return clip(workSegments(person, day), { from: start, to: start + duration })
    .reduce((missed, s) => missed - (s.to - s.from), duration)
}
export function statusFor(person: Person, start: number, duration: number, day: Segment): Availability {
  const missed = missedMinutes(person, start, duration, day)
  return missed === 0 ? 'full' : missed < duration ? 'partial' : 'none'
}
export function scoreOf(people: Person[], start: number, duration: number, day: Segment) {
  const score = { full: 0, partial: 0, none: 0, total: people.length }
  for (const p of people) score[statusFor(p, start, duration, day)]++
  return score
}
