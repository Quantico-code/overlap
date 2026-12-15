import { useState, type CSSProperties } from 'react'
import { Icon } from './Icon'
import { displayName } from './PersonRow'
import type { Availability, Person } from '../types'
import { COLORS, WORK_PRESETS } from '../lib/defaults'
import { clockNow, hm, myTz, offset } from '../lib/time'
import { formatOffset } from '../lib/format'
import { CitySearch } from './CitySearch'

const labels = { full: 'Available', partial: 'Partial', none: 'Off hours' }
const colors = { full: 'text-ok', partial: 'text-warn', none: 'text-mute' }
const options = Array.from({ length: 49 }, (_, i) => i * 30)
type Props = {
  person: Person; start: number; now: Date; status: Availability; ask: boolean; open: boolean
  setOpen(value: boolean): void; update(patch: Partial<Person>): void; remove(): void
}
export function PersonCard({ person: p, start, now, status, ask, open, setOpen, update, remove }: Props) {
  const [removing, setRemoving] = useState(false)
  function changeHours(start: number, end: number) {
    update({ work: end <= start ? { start: Math.min(start, 1380), end: Math.min(start + 60, 1440) } : { start, end } })
  }
  function hours(edge: 'start' | 'end') {
    const value = p.work[edge]
    return <select className="work-time num" value={value} disabled={p.flexible} aria-label={`Work ${edge}`}
      onChange={e => edge === 'start' ? changeHours(+e.target.value, p.work.end) : changeHours(p.work.start, +e.target.value)}>
      {!options.includes(value) && <option value={value}>{hm(value)}</option>}
      {options.map(m => <option key={m} value={m}>{m === 1440 ? '24:00' : hm(m)}</option>)}
    </select>
  }
  return <article style={{ '--person': p.color } as CSSProperties} className={`glass person-card min-w-0 ${removing ? 'removing' : ''} ${open ? 'z-40' : ''}`}
    onAnimationEnd={e => { if (e.animationName === 'cardOut') remove() }}>
    <div className="flex items-center gap-3">
      <button aria-label={`Change color for ${displayName(p)}`} className="avatar" title="Change color"
        onClick={() => update({ color: COLORS[(COLORS.indexOf(p.color) + 1) % COLORS.length] })}>{displayName(p)[0]}</button>
      <div className="min-w-0 flex-1">
        <input aria-label="Name" className="w-full min-w-0 border-b border-transparent bg-transparent text-[15px] font-semibold focus:border-line" value={displayName(p)} onChange={e => update({ name: e.target.value })} />
        <button className="flex max-w-full items-center gap-1 text-[13px] text-mute hover:text-text" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="truncate">{p.city || p.tz}</span><Icon name="down" size={13}/>
        </button>
      </div>
      {!ask && <button aria-label={`Remove ${displayName(p)}`} className="remove" onClick={() => setRemoving(true)}><Icon name="close" size={16}/></button>}
    </div>
    {open && <div className="popover city-pop left-0 lg:[.person-card:nth-child(4n)_&]:right-0 lg:[.person-card:nth-child(4n)_&]:left-auto">
      <CitySearch autoFocus onPick={place => { update({ city: place.city, tz: place.tz }); setOpen(false) }} onClose={() => setOpen(false)} />
    </div>}
    <div className="mt-4 flex flex-wrap items-baseline justify-between text-xs text-mute">
      <span className="num"><span className="text-text">{clockNow(p.tz, now, true)}</span> · {formatOffset(offset(p.tz, start) - offset(myTz(), start))}</span>
      <span className={`text-[11px] ${colors[status]}`}>{labels[status]}</span>
    </div>
    <div className="mt-3.5 flex items-center gap-1">
      {hours('start')}<span className="text-xs text-mute">–</span>{hours('end')}
      <button className="ml-auto flex items-center gap-1 text-[11px] text-mute" role="switch" aria-checked={p.flexible} aria-label="Flexible" title="Flexible" onClick={() => update({ flexible: !p.flexible })}>
        <span className="max-[360px]:hidden min-[1024px]:max-[1100px]:hidden">Flexible</span>
        <span className={`flex h-4 w-7 items-center rounded-full px-0.5 transition-colors ${p.flexible ? 'bg-accent' : 'bg-line'}`}>
          <span className={`size-3 rounded-full bg-white transition-transform duration-[180ms] ease-[var(--spring)] ${p.flexible ? 'translate-x-3' : ''}`} />
        </span>
      </button>
    </div>
    <div className="mt-2 flex h-[26px] items-center justify-between text-mute">
      <div className="presets flex gap-2 text-[11px]">
        {WORK_PRESETS.map(({ label, start, end }) => <button key={label} className="hover:text-text" onClick={() => update({ work: { start, end } })}>{label}</button>)}
      </div>

    </div>
  </article>
}
