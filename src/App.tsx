import { useEffect, useRef, useState } from 'react'
import type { AppState, Person, Reply, Slot } from './types'
import { useNow } from './hooks/useNow'
import { usePersistedState } from './hooks/usePersistedState'
import { COLORS, defaultState, initialState, DURATIONS, STORAGE_KEY } from './lib/defaults'
import { dateValue, localDay, minute, myTz, offset, onDate, rangeLabel, utcLabel } from './lib/time'
import { findBestTime } from './lib/best'
import { scoreOf, statusFor } from './lib/availability'
import { decodeState, encodeState, shareUrl } from './lib/share'
import { commonWindow } from './lib/replies'
import { buildIcs } from './lib/ics'
import { listTeams, saveTeam } from './lib/teams'
import type { Place } from './lib/cities'
import { CitySearch } from './components/CitySearch'
import { Confetti } from './components/Confetti'
import { copyText } from './components/CopyButton'
import { PersonCard } from './components/PersonCard'
import { HelpPage, ShortcutsSheet } from './components/ShortcutsSheet'
import { Timeline } from './components/Timeline'
import { Toast } from './components/Toast'
import { Icon } from './components/Icon'
import { PlannerHeading, TopBar } from './components/TopBar'

function readLink() { return decodeState(location.hash.replace(/^#help\//, '#')) }
function replyLabel(slot: Slot) {
  const zone = myTz()
  const { start, duration } = slot
  const label = rangeLabel(zone, start, duration, true)
  return offset(zone, start) === offset(zone, start + duration) ? `${label} · ${utcLabel(offset(zone, start))}` : label
}
function Replies({ replies, remove, useTime }: { replies: Reply[]; remove(index: number): void; useTime(slot: Slot): void }) {
  const common = commonWindow(replies)
  return <section className="glass replies mt-4 p-5">
    <h2 className="eyebrow mb-2">Replies · {replies.length}</h2>
    {replies.map((r, i) => <div className="flex items-center gap-3 py-2" key={i}>
      <strong className="w-[132px] max-w-[26%] truncate text-sm font-semibold">{r.name}</strong>
      <span className="num flex-1 text-sm text-mute">{replyLabel(r)}</span>
      <button className="size-6 text-mute hover:text-bad" aria-label={`Remove reply from ${r.name}`} onClick={() => remove(i)}>×</button>
    </div>)}
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
      {common ? <><span className="num text-ok">Everyone who replied is free {replyLabel(common)}</span>
        <button className="ghost text-lime" onClick={() => useTime(common)}>Use this time</button></> :
        <span className="text-warn">No time works for everyone who replied. Try Find best time.</span>}
    </div>
  </section>
}

function AddModal({ onPick, onClose }: { onPick(place: Place): void; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby="add-title" onCancel={onClose} className="m-auto w-[420px] max-w-[calc(100%-24px)] rounded-[20px] p-5">
    <h2 id="add-title" className="mb-4 text-lg font-semibold">Who are you meeting?</h2>
    <CitySearch onPick={onPick} onClose={onClose} />
  </dialog>
}

export default function App() {
  const [initial] = useState(readLink)
  const [state, setState] = usePersistedState<AppState>(STORAGE_KEY, initialState, initial?.state)
  const [proposal, setProposal] = useState<Slot | null>(initial?.proposal ?? null)
  const [legacy, setLegacy] = useState(initial?.legacy ?? false)
  const [help, setHelp] = useState(location.hash.startsWith('#help'))
  const ask = !!proposal
  const [replies, setReplies] = useState<Reply[]>(initial?.replies ?? [])
  const [name, setName] = useState(() => {
    try { return (localStorage.getItem('overlap:name') ?? '').slice(0, 40) } catch { return '' }
  })
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null)
  const [teams, setTeams] = useState(listTeams)
  const [teamName, setTeamName] = useState('')
  const [saving, setSaving] = useState(false)
  const [adding, setAdding] = useState(false)
  const [popover, setPopover] = useState<string | null>(null)
  const [sheet, setSheet] = useState(false)
  const [burst, setBurst] = useState<DOMRect | null>(null)
  const timeline = useRef<HTMLElement>(null)
  const teamForm = useRef<HTMLDivElement>(null)
  const times = useRef<HTMLButtonElement>(null)
  const link = useRef<HTMLButtonElement>(null)
  const request = useRef<HTMLButtonElement>(null)
  const now = useNow(1000)
  const { people, start, duration } = state
  const day = localDay(start)
  function toggleHelp() {
    location.hash = (help ? '' : 'help/') + 's=' + encodeState(state, replies, proposal)
  }

  function toast(text: string) { setNotice({ id: performance.now(), text }) }
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 2200)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    if (!burst) return
    const timer = setTimeout(() => setBurst(null), 1600)
    return () => clearTimeout(timer)
  }, [burst])
  useEffect(() => {
    const payload = encodeState(state, replies, proposal)
    const hash = (help ? '#help/s=' : '#s=') + payload
    if (location.hash !== hash) history.replaceState(null, '', hash)
    function changed() {
      const next = readLink()
      setHelp(location.hash.startsWith('#help'))
      setAdding(false); setPopover(null); setSaving(false); setSheet(false)
      window.scrollTo(0, 0)
      if (next && encodeState(next.state, next.replies, next.proposal) !== payload) {
        setState(next.state); setProposal(next.proposal); setReplies(next.replies); setLegacy(next.legacy)
      }
    }
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [state, replies, proposal, help, setState])
  useEffect(() => {
    if (!saving) return
    function outside(e: PointerEvent) {
      if (!teamForm.current?.contains(e.target as Node)) setSaving(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [saving])

  function setPeople(next: Person[]) { setState(prev => ({ ...prev, people: next })) }
  function addPerson(place: Place) {
    if (people.length >= 8) { toast('Eight people is plenty'); return }
    const color = COLORS.find(c => !people.some(p => p.color === c)) ?? COLORS[0]
    setPeople([...people, { id: crypto.randomUUID(), name: place.label, city: place.city, tz: place.tz,
      color, flexible: false, work: { start: 540, end: 1020 } }])
    setAdding(false)
    toast(`Added ${place.label}`)
  }
  function updatePerson(id: string, patch: Partial<Person>) {
    setPeople(people.map(p => p.id === id ? { ...p, ...patch } : p))
  }
  function removePerson(id: string) {
    setState(prev => ({ ...prev, people: prev.people.filter(p => p.id !== id) }))
    toast(`Removed ${people.find(p => p.id === id)?.name}`)
  }
  function setSlot(slot: Slot) {
    setState(prev => prev.start === slot.start && prev.duration === slot.duration ? prev : { ...prev, ...slot })
  }
  function setStart(min: number) {
    if (dateValue(min) < '1900-01-01' || dateValue(min) > '2099-12-31') return
    setSlot({ start: min, duration })
  }
  function setDuration(d: number) { setSlot({ start, duration: Math.min(480, Math.max(15, d)) }) }
  function changeDate(date: string | number) { setStart(onDate(start, date)) }
  function add() { if (people.length < 8) setAdding(true); else toast('The limit is eight people.') }
  function showSave() { setSaving(!saving); setTeamName(`Team ${teams.length + 1}`) }
  function reset() {
    setState(defaultState()); setReplies([]); setProposal(null); setPopover(null); setLegacy(false)
    toast('Reset to the sample team')
  }
  function bestTime() {
    const best = findBestTime(people, duration, day)
    setStart(best)
    const { full, total } = scoreOf(people, best, duration, day)
    if (total && full === total) {
      setBurst(timeline.current!.getBoundingClientRect())
      toast('Best time found')
    } else toast('Closest time found')
  }
  function calendar() {
    const file = new Blob([buildIcs(state, replies)], { type: 'text/calendar' })
    const el = document.createElement('a')
    el.href = URL.createObjectURL(file)
    el.download = 'overlap-meeting.ics'
    el.click()
    setTimeout(() => URL.revokeObjectURL(el.href), 1000)
    toast('Calendar file ready')
  }
  function rememberName(value: string) {
    setName(value)
    try { localStorage.setItem('overlap:name', value) } catch { return }
  }
  async function send() {
    const reply = { name: name.trim() || 'Guest', start, duration }
    rememberName(reply.name)
    const next = [...replies.filter(r => r.name !== reply.name), reply].slice(-12)
    const meeting = proposal ? { ...state, start: proposal.start, duration: proposal.duration } : state
    const url = shareUrl(meeting, next, false)
    let shared = false
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Overlap', text: 'My best time for the meeting', url })
        shared = true
      } catch (error) { if (error instanceof Error && error.name === 'AbortError') return }
    }
    if (!shared && !await copyText(url)) { toast('Could not copy the reply link.'); return }
    setReplies(next)
    setState(meeting)
    setProposal(null)
    toast(shared ? 'Reply added. Send the link back.' : 'Reply link copied. Send it back to the organiser.')
  }
  function save() {
    const team = saveTeam(teamName.trim(), people)
    const saved = listTeams()
    setTeams(saved); setSaving(false)
    toast(saved[0]?.id === team.id ? 'Team saved' : 'Could not save team')
  }
  function load(id: string) {
    const team = teams.find(t => t.id === id)
    if (!team) return
    setPeople(structuredClone(team.people).map(p => ({ ...p, id: crypto.randomUUID() })))
    toast(`Loaded ${team.name}`)
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      const target = e.target
      if (e.metaKey || e.altKey || e.ctrlKey) return
      if (target instanceof HTMLElement && (target.matches('input,select,textarea') || target.isContentEditable)) return
      const key = e.key.toLowerCase()
      if (key === 'escape') {
        if (sheet) setSheet(false)
        else if (adding) setAdding(false)
        else if (help) toggleHelp()
        else { setPopover(null); setSaving(false) }
      } else if (key === '?') setSheet(!sheet)
      else if (sheet || adding) return
      else if (key === 'h') toggleHelp()
      else if (help) return
      else if (key === '[' || key === ']') changeDate(key === '[' ? -1 : 1)
      else if (key === 'd') changeDate(dateValue(minute()))
      else if (key === 'n') setStart(Math.floor(minute() / 15) * 15 + 15)
      else if (key === 'a' && !ask) add()
      else if (key === 's' && !ask) showSave()
      else if (key === 'home') setStart(day.from)
      else if (key === 'end') setStart(day.to - 15)
      else if (key === 'pageup' || key === 'pagedown') setDuration(duration + (key === 'pageup' ? 30 : -30))
      else if (key === 'arrowup' || key === 'arrowdown') setStart(start + (key === 'arrowup' ? 60 : -60))
      else if (key === 'arrowleft' || key === 'arrowright') {
        const delta = key === 'arrowright' ? 15 : -15
        if (e.shiftKey) setDuration(duration + delta)
        else setStart(start + delta)
      } else if (key === 'f') bestTime()
      else if (key === 'c') calendar()
      else if (key === 't') times.current?.click()
      else if (key === 'l') link.current?.click()
      else if (key === 'r') request.current?.click()
      else if (/^[1-6]$/.test(key)) setDuration(DURATIONS[Number(key) - 1])
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })

  return <main className="shell">
    <TopBar onShortcuts={() => setSheet(true)} onReset={reset} help={help} toggleHelp={toggleHelp}/>
    {help ? <HelpPage back={toggleHelp}/> : <>
    <PlannerHeading start={start} change={changeDate}/>
    {legacy && <p className="mb-4 text-sm text-warn" role="alert">This older link had no date or time zone. Check the meeting and replies. They use today in your time zone.</p>}
    {ask && <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="flex min-w-[220px] flex-1 items-center justify-between gap-3 rounded-[14px] border border-lime bg-lime/10 px-4 py-3 text-sm">
        <p><strong>Pick your best time.</strong> Proposed: {replyLabel(proposal)}. Send the reply link back to the organizer.</p>
        <button className="text-xl" aria-label="Leave reply mode" onClick={() => { setSlot(proposal); setProposal(null) }}>×</button>
      </div>
      <input className="field max-w-[230px]" aria-label="Your name" placeholder="Your name" maxLength={40} value={name} onChange={e => rememberName(e.target.value)} />
    </div>}
    <Timeline ref={timeline} state={state} day={day} ask={ask} replies={replies} actions={{ times, link, ask: request, calendar, toast }}
      setStart={setStart} setDuration={setDuration} setSlot={setSlot} onPrimary={ask ? send : bestTime} />
    {!ask && replies.length > 0 && <Replies replies={replies} remove={i => setReplies(replies.filter((_, j) => j !== i))}
      useTime={slot => { setSlot(slot); toast('Window moved') }} />}
    <section className="fade-up mt-6 [animation-delay:120ms]" aria-labelledby="people">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="people"><Icon name="people" size={21}/>People <span className="num">{people.length}</span></h2>
        {!ask && <div className="flex items-center gap-2">
          {teams.length > 0 && <select className="ghost team-select" value="" aria-label="Load a team" onChange={e => load(e.target.value)}>
            <option value="" disabled>Load a team…</option>
            {teams.map(t => <option value={t.id} key={t.id}>{t.name}</option>)}
          </select>}
          <div className="relative" ref={teamForm}>
            <button className="ghost text-mute" aria-expanded={saving} onClick={showSave}><Icon name="save" size={15}/>Save team</button>
            {saving && <form className="popover right-0 bottom-full mb-2 flex w-[min(300px,85vw)] gap-2" onSubmit={e => { e.preventDefault(); save() }}
              onKeyDown={e => { if (e.key === 'Escape') setSaving(false) }}>
              <input autoFocus className="field min-w-0" aria-label="Team name" value={teamName} onChange={e => setTeamName(e.target.value)} onFocus={e => e.target.select()} />
              <button className="primary" disabled={!teamName.trim()}>Save</button>
            </form>}
          </div>
          <button className="ghost add" aria-disabled={people.length >= 8} onClick={add}><Icon name="plus" size={16}/>Add person</button>
        </div>}
      </div>
      <div className="people-grid">
        {people.map(p => <PersonCard key={p.id} person={p} start={start} now={now} status={statusFor(p, start, duration, day)} ask={ask}
          open={popover === p.id} setOpen={value => setPopover(value ? p.id : null)} update={patch => updatePerson(p.id, patch)} remove={() => removePerson(p.id)} />)}
      </div>
    </section>
    </>}
    {adding && <AddModal onClose={() => setAdding(false)} onPick={addPerson} />}
    {sheet && <ShortcutsSheet onClose={() => setSheet(false)} />}
    {notice && <Toast key={notice.id} text={notice.text} />}
    {burst && <Confetti fire rect={burst} />}
  </main>
}
