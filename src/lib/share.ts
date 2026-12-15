import type { AppState, Person, Reply, Slot, UrlState } from '../types'
import { COLORS } from './defaults'
import { DAY, todayAt } from './time'

export function encodeState(state: AppState, replies: Reply[] = [], proposal: Slot | null = null): string {
  const payload = {
    v: 3, s: state.start, d: state.duration,
    p: state.people.map(p => [p.name, p.city, p.tz, p.work.start, p.work.end, +p.flexible, p.color]),
    q: replies.map(r => [r.name, r.start, r.duration]), a: proposal && [proposal.start, proposal.duration],
  }
  return btoa(encodeURIComponent(JSON.stringify(payload))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}
function inRange(n: unknown, low: number, high: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= low && n <= high
}
export function decodeState(hash: string): UrlState | null {
  try {
    const raw = hash.replace(/^#/, '').replace(/^s=/, '').replaceAll('-', '+').replaceAll('_', '/')
    const { v, s, d, p, q, a } = JSON.parse(decodeURIComponent(atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, '='))))
    const legacy = v === 1 || v === 2
    const validStart = (n: unknown) => legacy ? inRange(n, 0, 1439) : inRange(n, -37000000, 69000000)
    const resolve = (n: number) => legacy ? todayAt(n) : n
    if ((!legacy && v !== 3) || !validStart(s) || !inRange(d, 15, 480) || !Array.isArray(p) || p.length > 12) return null
    const people: Person[] = []
    for (const row of p) {
      if (!Array.isArray(row)) return null
      const [name, city, tz, start, end, flexible, color] = row
      if (typeof name !== 'string' || typeof city !== 'string' || typeof tz !== 'string' ||
          !inRange(start, 0, DAY) || !inRange(end, 0, DAY) || start >= end) return null
      new Intl.DateTimeFormat('en-GB', { timeZone: tz })
      people.push({ id: crypto.randomUUID(), name, city, tz, work: { start, end }, flexible: flexible === 1,
        color: COLORS.includes(color) ? color : COLORS[people.length % COLORS.length] })
    }
    const replies: Reply[] = []
    if (v !== 1 && Array.isArray(q)) {
      for (const row of q) {
        if (!Array.isArray(row)) continue
        const [name, start, duration] = row
        if (typeof name === 'string' && name.trim() && name.length <= 40 && validStart(start) && inRange(duration, 15, 480)) {
          replies.push({ name, start: resolve(start), duration })
          if (replies.length === 12) break
        }
      }
    }
    const state = { people, start: resolve(s), duration: d }
    const proposal = v === 2 && a === 1 ? state : v === 3 && Array.isArray(a) && validStart(a[0]) && inRange(a[1], 15, 480)
      ? { start: a[0], duration: a[1] } : null
    return { state, replies, proposal, legacy }
  } catch { return null }
}
export function shareUrl(state: AppState, replies: Reply[] = [], ask = false): string {
  return location.origin + location.pathname + '#s=' + encodeState(state, replies, ask ? state : null)
}
