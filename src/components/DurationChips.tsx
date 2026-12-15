import { DURATIONS } from '../lib/defaults'
import { durationLabel } from '../lib/format'

function shortDuration(d: number) { return d < 60 ? `${d}m` : `${d / 60}h` }
export function DurationChips({ duration, setDuration }: { duration: number; setDuration(d: number): void }) {
  return <div role="group" aria-label="Duration" className="flex gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]">
    {DURATIONS.map(d => <button className="chip" key={d} title={durationLabel(d)} aria-pressed={duration === d}
      onClick={e => { setDuration(d); e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest' }) }}>{shortDuration(d)}</button>)}
  </div>
}
