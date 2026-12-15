import { useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Segment, Slot } from '../types'
import { clockAt, dayDifference, dayShift, myTz, offset, utcLabel } from '../lib/time'
import { Icon } from './Icon'

type Mode = 'move' | 'left' | 'right'
type Props = Slot & { day: Segment; onChange(slot: Slot): void }
type Drag = Props & { x: number; width: number; mode: Mode; id: number }
const clamp = (d: number) => Math.max(15, Math.min(480, d))

function position(drag: Drag, x: number): Slot {
  const { mode, start, duration, width, day } = drag
  const delta = Math.round((x - drag.x) / width * (day.to - day.from) / 15) * 15
  const bound = (s: number) => Math.max(day.from, Math.min(day.to - 15, s))
  if (mode === 'move') return { start: bound(start + delta), duration }
  if (mode === 'right') return { start, duration: clamp(duration + delta) }
  const next = bound(start + duration - clamp(duration - delta))
  return { start: next, duration: start + duration - next }
}

export function MeetingWindow(props: Props) {
  const { start, duration, day: { from, to }, onChange } = props
  const zone = myTz(), span = to - from, end = start + duration
  const drag = useRef<Drag | null>(null)
  const [moving, setMoving] = useState(false)
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  function begin(e: PointerEvent, mode: Mode) {
    if (drag.current || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const el = root.current!
    el.setPointerCapture(e.pointerId)
    drag.current = { ...props, x: e.clientX, id: e.pointerId, mode, width: el.getBoundingClientRect().width }
    setMoving(true)
  }
  function move(e: PointerEvent) {
    const active = drag.current
    if (active?.id === e.pointerId) onChange(position(active, e.clientX))
  }
  function finish(e: PointerEvent) {
    if (drag.current?.id !== e.pointerId) return
    if (e.type === 'pointerup') {
      move(e)
      const rect = root.current!.getBoundingClientRect()
      setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, id: e.timeStamp })
    }
    drag.current = null
    setMoving(false)
  }
  const choices = useMemo(() => Array.from({ length: Math.ceil(span / 15) }, (_, i) => {
    const t = from + i * 15
    return <option key={t} value={t}>{clockAt(zone, t)} · {utcLabel(offset(zone, t))}</option>
  }), [span, from, zone])
  const left = (start - from) / span * 100, width = Math.min(duration, to - start) / span * 100
  const shift = dayDifference(zone, start, end)
  const change = offset(zone, end) !== offset(zone, start)
  const label = `${clockAt(zone, start)}–${clockAt(zone, end)}${shift ? ' ' + dayShift(shift) : ''}`
  return <div ref={root} className={`aligned pointer-events-none z-10 ${moving ? 'dragging' : ''}`}
    onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
    <div className="meeting" style={{ left: `${left}%`, width: `${width}%` }} role="slider" tabIndex={0} aria-label="Meeting window"
      aria-valuemin={0} aria-valuemax={span - 15} aria-valuenow={start - from} aria-valuetext={label}
      onPointerDown={e => begin(e, 'move')}>
      <button tabIndex={-1} className="handle handle-start" aria-label="Resize start" onPointerDown={e => begin(e, 'left')} />
      <button tabIndex={-1} className="handle handle-end" aria-label="Resize end" onPointerDown={e => begin(e, 'right')} />
    </div>
    <div className="window-label num" style={{ left: `clamp(70px, ${left + width / 2}%, 100% - 70px)` }}>
      <div className="drag-label" onPointerDown={e => begin(e, 'move')}><Icon name="grip" size={15}/>{label}</div>
      <label className="choose-time"><Icon name="down" size={15}/>
        <select aria-label="Meeting start" value={start} onChange={e => onChange({ start: Number(e.target.value), duration })}>{choices}</select>
      </label>
    </div>
    {change && <span className="clock-change">Ends at {utcLabel(offset(zone, end))} · {duration} min</span>}
    {ripple && <span className="ripple" key={ripple.id} style={{ left: ripple.x, top: ripple.y }} onAnimationEnd={() => setRipple(null)} />}
  </div>
}
