import { useEffect, useRef, useState, type Ref } from 'react'
import type { AppState, Reply, Segment } from '../types'
import { scoreOf } from '../lib/availability'
import { scoreWord, summaryText } from '../lib/format'
import { shareUrl } from '../lib/share'
import { CopyButton } from './CopyButton'

export type Actions = {
  times: Ref<HTMLButtonElement>; ask: Ref<HTMLButtonElement>; link: Ref<HTMLButtonElement>
  calendar(): void; toast(text: string): void
}
type Props = { state: AppState; day: Segment; replies: Reply[]; actions: Actions }
export function ScoreBar({ state, day, replies, actions }: Props) {
  const { full, total, partial } = scoreOf(state.people, state.start, state.duration, day)
  const { label, tone } = scoreWord(full, total)
  const [rolling, setRolling] = useState(full)
  const shown = useRef(full)
  const wasBelow = useRef(full < total)
  const [celebrate, setCelebrate] = useState(false)
  useEffect(() => {
    setCelebrate(wasBelow.current && total > 0 && full === total)
    wasBelow.current = full < total
    const from = shown.current, begin = performance.now()
    let frame = 0
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - begin) / 260))
      shown.current = Math.round(from + (full - from) * (1 - Math.pow(1 - t, 3)))
      setRolling(shown.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.current = full; setRolling(full) }
    else if (from !== full) frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [full, partial, total])
  const color = !total ? 'mute' : tone === 'perfect' ? 'ok' : tone === 'bad' ? 'bad' : 'warn'
  return <div className="score-bar">
    <div className={`score ${celebrate ? 'perfect' : ''}`} aria-live="polite">
      <svg viewBox="0 0 36 36" width="35" height="35" fill="none" strokeWidth="4" aria-hidden="true">
        <circle cx="18" cy="18" r="15" stroke="var(--color-line)"/>
        <circle cx="18" cy="18" r="15" stroke="var(--color-accent)" pathLength="100" strokeLinecap="round" transform="rotate(-90 18 18)" strokeDasharray={`${100 * full / (total || 1)} 100`} />
      </svg>
      <span className="num"><strong className="count">{rolling} / {total}</strong> available</span>
      <span className="tone" style={{ color: `var(--color-${color})` }}>{label}</span>
    </div>
    <div className="actions">
      <button className="ghost" onClick={actions.calendar}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>Add to calendar
      </button>
      <CopyButton ref={actions.times} icon="copy" label="Copy times" text={() => summaryText(state, replies)} onCopied={() => actions.toast('Times copied')} />
      <CopyButton ref={actions.ask} icon="chat" label="Ask for replies" text={() => shareUrl(state, replies, true)} onCopied={() => actions.toast('Reply link copied. Send it to your team.')} />
      <CopyButton ref={actions.link} icon="link" label="Copy link" text={() => shareUrl(state, replies)} onCopied={() => actions.toast('Link copied')} />
    </div>
  </div>
}
