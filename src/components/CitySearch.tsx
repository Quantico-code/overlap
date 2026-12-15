import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { searchPlaces, type Place } from '../lib/cities'

type Props = { autoFocus?: boolean; onPick(place: Place): void; onClose(): void; placeholder?: string }
export function CitySearch({ autoFocus, onPick, onClose, placeholder = 'Search a city or time zone' }: Props) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const id = useId()
  const results = searchPlaces(query, 8)
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) onClose()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [onClose])
  useEffect(() => {
    root.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [selected, query])
  function keyboard(e: KeyboardEvent) {
    if (e.key === 'Escape') onClose()
    else if (results.length && e.key === 'Enter') onPick(results[selected])
    else if (results.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setSelected((selected + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  return <div ref={root}>
    <div className="relative">
      <svg className="pointer-events-none absolute top-3.5 left-3 text-mute" aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" fill="none" strokeWidth="1.8"><circle cx="8" cy="8" r="6"/><path d="m13 13 5 5"/></svg>
      <input autoFocus={autoFocus} autoComplete="off" aria-label={placeholder} placeholder={placeholder} role="combobox" aria-expanded="true" aria-controls={id}
        aria-activedescendant={results.length ? `${id}-${selected}` : undefined} value={query} onKeyDown={keyboard}
        className="w-full rounded-xl border border-line bg-transparent py-2.5 pr-3 pl-9 text-base placeholder:text-mute focus:border-accent"
        onChange={e => { setQuery(e.target.value); setSelected(0) }} />
    </div>
    <div id={id} role="listbox" aria-label="Places" className="mt-2 max-h-[min(352px,48dvh)] overflow-y-auto">
      {results.map((r, i) => <div key={`${r.label}-${r.tz}`} id={`${id}-${i}`} role="option" aria-selected={selected === i}
        className="city-choice flex h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-2" onClick={() => onPick(r)} onMouseMove={() => setSelected(i)}>
        <div className="min-w-0"><div className="truncate text-sm">{r.label}</div><div className="truncate text-xs text-mute">{r.sub.slice(0, r.sub.lastIndexOf(' · '))}</div></div>
        <span className="num font-mono text-xs">{r.sub.slice(-5)}</span>
      </div>)}
      {!results.length && <p className="py-3 text-center text-sm text-mute">No places found.</p>}
    </div>
  </div>
}
