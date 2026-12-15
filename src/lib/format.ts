import type { AppState, Reply } from '../types'
import { rangeLabel, myTz, utcLabel, offset } from './time'
import { shareUrl } from './share'

export function summaryText(state: AppState, replies: Reply[] = []): string {
  const { start, duration, people } = state
  return [
    `Meeting: ${rangeLabel(myTz(), start, duration, true)} (${myTz()}, starts at ${utcLabel(offset(myTz(), start))})`, `${duration} minutes`, '',
    ...people.map(p => `${rangeLabel(p.tz, start, duration, true)} (${p.tz}, ${utcLabel(offset(p.tz, start))}) · ${p.name}${p.city ? ' · ' + p.city : ''}`), '', `Find a time that suits you: ${shareUrl(state, replies)}`,
  ].join('\n')
}
export function durationLabel(d: number): string {
  return d < 60 ? `${d} min` : d === 60 ? '1 hour' : `${d / 60} hours`
}
export function scoreWord(full: number, total: number): { label: string; tone: 'perfect' | 'good' | 'tight' | 'bad' } {
  if (!total) return { label: 'Add someone', tone: 'tight' }
  if (full === total) return { label: 'Perfect', tone: 'perfect' }
  if (full / total >= .75) return { label: 'Good', tone: 'good' }
  if (full / total >= .5) return { label: 'Tight', tone: 'tight' }
  return { label: 'Awkward', tone: 'bad' }
}
export function formatOffset(minutes: number): string {
  if (!minutes) return 'same time as you'
  const n = Math.abs(minutes)
  return `${minutes > 0 ? '+' : '−'}${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}`
}
