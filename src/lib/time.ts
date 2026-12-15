import type { Person, Segment } from '../types'

// Meeting and reply starts are UTC minutes since 1970. Only work hours use wall minutes.
export const DAY = 1440
export function mod(n: number, m = DAY): number { return ((n % m) + m) % m }
export function instant(min: number): Date { return new Date(min * 60000) }
export function minute(date = new Date()): number { return Math.floor(date.getTime() / 60000) }
export function myTz(): string { return Intl.DateTimeFormat().resolvedOptions().timeZone }
export function hm(min: number): string {
  const n = Math.floor(mod(min))
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
}

const formats = new Map<string, Intl.DateTimeFormat>()
function formatter(tz: string, style: 'hm' | 'hms' | 'date' | 'parts') {
  const key = `${tz}:${style}`
  let fmt = formats.get(key)
  if (!fmt) {
    const options: Intl.DateTimeFormatOptions = style === 'date'
      ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
      : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...(style === 'hms' && { second: '2-digit' }),
          ...(style === 'parts' && { year: 'numeric', month: 'numeric', day: 'numeric' }) }
    fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...options })
    formats.set(key, fmt)
  }
  return fmt
}
export function clockNow(tz: string, now: Date, withSeconds = false): string {
  return formatter(tz, withSeconds ? 'hms' : 'hm').format(now)
}
export function clockAt(tz: string, min: number): string { return clockNow(tz, instant(min)) }
export function dateLabelAt(tz: string, min: number): string { return formatter(tz, 'date').format(instant(min)) }
export function offset(tz: string, min: number): number {
  const parts = formatter(tz, 'parts').formatToParts(instant(min))
  const { year, month, day, hour, minute: m } = Object.fromEntries(parts.map(p => [p.type, Number(p.value)]))
  return Date.UTC(year, month - 1, day, hour, m) / 60000 - min
}
export function utcLabel(n: number): string { return `UTC${n < 0 ? '−' : '+'}${hm(Math.abs(n))}` }
export function dayDifference(tz: string, start: number, end: number, baseZone = tz): number {
  return Math.floor((end + offset(tz, end)) / DAY) - Math.floor((start + offset(baseZone, start)) / DAY)
}
export function dayShift(n: number): string { return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '' }
export function rangeLabel(tz: string, start: number, duration: number, dated = false): string {
  const end = start + duration
  const crosses = dayDifference(tz, start, end)
  const changes = offset(tz, start) !== offset(tz, end)
  const label = (t: number, date: boolean) => `${date ? dateLabelAt(tz, t) + ' ' : ''}${clockAt(tz, t)}${changes ? ' ' + utcLabel(offset(tz, t)) : ''}`
  return `${label(start, dated)}–${label(end, dated && !!crosses)}${!dated && crosses ? ' ' + dayShift(crosses) : ''}`
}

// Construct both midnights separately: the distance need not be 24 hours.
export function localDay(start: number): Segment {
  const d = instant(start)
  const at = (delta: number) => minute(new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta))
  return { from: at(0), to: at(1) }
}
export function dateValue(start: number): string {
  const d = instant(start)
  return instant(start - d.getTimezoneOffset()).toISOString().slice(0, 10)
}
export function onDate(start: number, date: string | number): number {
  const d = instant(start)
  if (typeof date === 'number') d.setDate(d.getDate() + date)
  else {
    if (date === dateValue(start)) return start
    const [y, m, day] = date.split('-').map(Number)
    d.setFullYear(y, m - 1, day)
  }
  return minute(d)
}
export function todayAt(wall: number): number {
  const d = new Date()
  d.setHours(0, wall, 0, 0)
  return minute(d)
}

// Divide the absolute timeline at every offset change. Project the daily schedule
// separately onto each constant-offset interval, including both repeated hours.
const workCache = new Map<string, Segment[]>()
export function workSegments(person: Person, day: Segment): Segment[] {
  const { tz, work } = person
  const key = `${tz}:${work.start}:${work.end}:${day.from}:${day.to}`
  const hit = workCache.get(key)
  if (hit) return hit
  const result: Segment[] = []
  const limit = day.to + 480 // meetings can extend up to eight hours past midnight
  let from = day.from, shift = offset(tz, from)
  function append(to: number) {
    for (let midnight = from - mod(from + shift); midnight < to; midnight += DAY) {
      const a = Math.max(from, midnight + work.start), b = Math.min(to, midnight + work.end)
      if (b > a) result.push({ from: a, to: b })
    }
  }
  for (let cursor = from; cursor < limit; cursor += 60) {
    let hi = Math.min(cursor + 60, limit), lo = cursor
    const next = offset(tz, hi)
    if (shift === next) continue
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2)
      if (offset(tz, mid) === shift) lo = mid
      else hi = mid
    }
    append(hi)
    from = hi
    shift = next
  }
  append(limit)
  if (workCache.size >= 128) workCache.clear()
  workCache.set(key, result)
  return result
}
