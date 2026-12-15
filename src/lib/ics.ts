import type { AppState, Reply } from '../types'
import { summaryText } from './format'
import { instant } from './time'

export function toIcsUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
}
function escapeText(text: string) {
  return text.replace(/[\\,;]/g, '\\$&').replace(/\r\n?|\n/g, '\\n')
}
export function buildIcs(state: AppState, replies: Reply[] = []): string {
  const names = state.people.map(p => escapeText(p.name)).join(', ')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Overlap//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@overlap`, `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(instant(state.start))}`, `DTEND:${toIcsUtc(instant(state.start + state.duration))}`,
    `SUMMARY:Meeting: ${names}`.slice(0, 120), `DESCRIPTION:${escapeText(summaryText(state, replies))}`,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Meeting in 15 minutes',
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
}
