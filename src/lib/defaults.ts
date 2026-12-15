import type { AppState } from '../types'
import { myTz, localDay, minute, todayAt } from './time'
import { findBestTime } from './best'
import { zoneLabel } from './cities'

export const COLORS = ['#64C3FF', '#B396FF', '#FFB676', '#61E6C0', '#FF89AF', '#68E9FC', '#F2D16B', '#819DFF']
export const DURATIONS = [30, 45, 60, 90, 120, 180]
export const WORK_PRESETS = [
  { label: '9–5', start: 540, end: 1020 }, { label: '8–4', start: 480, end: 960 },
  { label: '10–6', start: 600, end: 1080 }, { label: 'Early', start: 420, end: 900 },
  { label: 'Late', start: 660, end: 1140 },
]
export function defaultState(): AppState {
  const mine = myTz()
  const people = [
    ['You', zoneLabel(mine), mine], ['Alex', 'San Francisco', 'America/Los_Angeles'],
    ['Priya', 'Berlin', 'Europe/Berlin'], ['Kenji', 'Tokyo', 'Asia/Tokyo'],
  ].map(([name, city, tz], i) => ({ id: crypto.randomUUID(), name, city, tz, color: COLORS[i],
    work: { start: 540, end: 1020 }, flexible: false })).filter((p, i) => i === 0 || p.tz !== mine)
  return { people, start: findBestTime(people, 60, localDay(minute())), duration: 60 }
}
export const STORAGE_KEY = 'overlap:v3'
export function initialState(): AppState {
  try {
    const old = JSON.parse(localStorage.getItem('overlap:v1') ?? 'null')
    if (old && Array.isArray(old.people) && Number.isInteger(old.start) && old.start >= 0 && old.start < 1440) {
      return { ...old, start: todayAt(old.start) }
    }
  } catch { /* Storage is optional. */ }
  return defaultState()
}
