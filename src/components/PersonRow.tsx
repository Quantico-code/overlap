import type { CSSProperties } from 'react'
import type { Person, Segment } from '../types'
import { clip, statusFor } from '../lib/availability'
import { clockAt, dayDifference, dayShift, myTz, offset, rangeLabel, utcLabel, workSegments } from '../lib/time'
import { Icon } from './Icon'

type Props = { person: Person; day: Segment; start: number; duration: number }
export function displayName(p: Person) { return p.name === 'You' && p.tz !== myTz() ? 'Host' : p.name }
export function PersonRow({ person: p, day, start, duration }: Props) {
  const status = statusFor(p, start, duration, day)
  const name = displayName(p)
  const startLabel = clockAt(p.tz, start)
  const shift = dayShift(dayDifference(p.tz, start, start, myTz()))
  const work = p.flexible ? [day] : clip(workSegments(p, day), day)
  const sun = startLabel >= '06:00' && startLabel < '18:00'
  const label = `${rangeLabel(p.tz, start, duration, true)} · ${utcLabel(offset(p.tz, start))}`
  const span = day.to - day.from
  return <div className="person-row" style={{ '--person': p.color } as CSSProperties}>
    <div className="row-label">
      <span className="avatar">{name[0]}</span>
      <div className="row-identity"><div className="row-name truncate" title={name}>{name}</div>
        <div className="truncate text-mute" title={p.tz}>{p.city || p.tz}</div>
      </div>
    </div>
    <div className={`track ${p.flexible ? 'flexible' : ''}`} title={p.flexible ? 'Flexible' : undefined}>
      {work.map(s => <span key={s.from} className="segment" style={{ left: `${(s.from - day.from) / span * 100}%`, width: `${(s.to - s.from) / span * 100}%` }} />)}
    </div>
    <div className="badge num" title={label} aria-label={label}>
      {shift && <sup>{shift}</sup>}{startLabel}
      <span className={sun ? 'sun' : 'moon'}><Icon name={sun ? 'sun' : 'moon'} size={18}/></span>
      <span className="sr-only">{status}</span>
    </div>
  </div>
}
