import { useRef, type MouseEvent, type Ref } from 'react'
import type { AppState, Reply, Segment, Slot } from '../types'
import { clockAt, myTz } from '../lib/time'
import { DurationChips } from './DurationChips'
import { MeetingWindow } from './MeetingWindow'
import { PersonRow } from './PersonRow'
import { ScoreBar, type Actions } from './ScoreBar'
import { Icon } from './Icon'

type Props = {
  state: AppState; day: Segment; ask: boolean; replies: Reply[]; actions: Actions
  setStart(min: number): void; setDuration(d: number): void; setSlot(slot: Slot): void
  onPrimary(): void; ref: Ref<HTMLElement>
}
export function Timeline({ state, day, ask, replies, actions, setStart, setDuration, setSlot, onPrimary, ref }: Props) {
  const { people, start, duration } = state
  const span = day.to - day.from, zone = myTz()
  const ruler = useRef<HTMLDivElement>(null)
  const pointer = useRef<number | null>(null)
  function click(e: MouseEvent) {
    if (pointer.current === null || Math.abs(e.clientX - pointer.current) > 4) return
    const { left, right, width } = ruler.current!.getBoundingClientRect()
    if (e.clientX >= left && e.clientX <= right) {
      const t = 15 * Math.round(((e.clientX - left) / width * span - duration / 2) / 15)
      setStart(day.from + Math.max(0, Math.min(span - 15, t)))
    }
  }
  const ticks = Array.from({ length: Math.ceil(span / 180) }, (_, i) => i * 180).filter(n => n < span - 75)
  return <section ref={ref} className="planner glass fade-up" aria-label="Meeting planner">
    <div className="controls">
      <div className="duration-label"><Icon name="clock" size={17}/>Duration</div>
      <DurationChips duration={duration} setDuration={setDuration} />
      <button className="primary" onClick={onPrimary}>
        {ask ? <><Icon name="send"/>Send my reply</> : <><Icon name="sparkle"/>Find best time</>}
      </button>
    </div>
    {people.length === 0 ? <div className="mt-6 grid h-[120px] place-items-center rounded-2xl border border-dashed border-line text-sm text-mute">Add someone to see their day.</div> :
      <div className="chart" onPointerDownCapture={e => { pointer.current = (e.target as Element).closest('.meeting,.window-label') ? null : e.clientX }} onClick={click}>
        <div className="ruler num" ref={ruler}>
          {ticks.map(t => <span key={t} style={{ left: `${t / span * 100}%` }}>{clockAt(zone, day.from + t).replace(':00', '')}</span>)}
          <span style={{ left: '100%' }}>24</span>
        </div>
        <div className="aligned grid-lines">{ticks.map(t => <i key={t} style={{ left: `${t / span * 100}%` }}/>)}</div>
        {people.map(p => <PersonRow key={p.id} person={p} start={start} duration={duration} day={day} />)}
        <MeetingWindow start={start} duration={duration} day={day} onChange={setSlot} />
      </div>}
    <ScoreBar state={state} day={day} replies={replies} actions={actions} />
  </section>
}
