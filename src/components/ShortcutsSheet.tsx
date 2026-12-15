import { useEffect, useRef } from 'react'
import { Icon } from './Icon'

const shortcuts = [
  ['Move 15 minutes', '←  →'], ['Move one hour', '↑  ↓'], ['Change length by 15 min', 'Shift + ←  →'],
  ['Change length by 30 min', 'PgUp / PgDn'], ['First / last start of day', 'Home / End'],
  ['Choose a duration', '1 – 6'], ['Previous / next day', '[  ]'], ['Go to today', 'D'],
  ['Next quarter hour from now', 'N'], ['Find best time', 'F'], ['Add a person', 'A'], ['Save team', 'S'],
  ['Copy times', 'T'], ['Copy link', 'L'], ['Ask for replies', 'R'], ['Add to calendar', 'C'],
  ['Toggle help page', 'H'], ['Toggle shortcuts', '?'], ['Close', 'Esc'],
]
function Keys() {
  return <div className="keys">{shortcuts.map(([description, keys]) => <div key={keys}>
    <span>{description}</span><kbd>{keys}</kbd>
  </div>)}</div>
}
export function ShortcutsSheet({ onClose }: { onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog className="sheet" aria-labelledby="shortcuts-heading" ref={dialog} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="min-h-full p-6">
      <div className="mb-5 flex items-center justify-between"><h2 id="shortcuts-heading" className="text-xl font-bold">Shortcuts</h2>
        <button className="size-8 rounded-lg text-xl text-mute hover:text-text" aria-label="Close shortcuts" onClick={onClose}>×</button>
      </div>
      <Keys/>
    </div>
  </dialog>
}

const topics = [
  ['Choose the date and time', 'Use the calendar or the arrows beside it. Times on the ruler use your device’s time zone. Tap the chart or drag the glowing window. Use the small arrow beside the time to pick an exact start. Drag either edge to change the length.'],
  ['Read the timeline', 'Each color shows someone’s work hours. Their local start is on the right. +1 means tomorrow relative to your selected date. −1 means yesterday. The sun and moon show day or night. A meeting can run past the end of the ruler.'],
  ['Plan around clock changes', 'The duration always counts real minutes. On daylight saving days the ruler can be shorter or longer. Missing hours are skipped. For repeated times, use the start menu to choose the UTC offset (the difference from world time). Copy times includes each local date and zone.'],
  ['Set up your team', 'Add a city, then edit the name, city or hours in People. Select an initial to change its color. Flexible means any time works. Find best time checks the selected day. If no time fits everyone, it suggests a close match. Save team keeps your list in this browser.'],
  ['Share and collect replies', 'Copy link shares one exact meeting. Ask for replies copies a link for someone to choose a time. They enter their name and send the reply link back. Open it, then use Ask for replies again for the next person. Use a different name for each person. Separate links do not sync.'],
  ['Use the common time', 'Replies show dates and times in your zone. If everyone who replied shares at least 15 minutes, choose Use this time. Then copy the new link or download the meeting with Add to calendar. Import the file to set a 15-minute reminder.'],
  ['Privacy and offline access', 'Anyone with the link can see names, cities, schedules and replies. Share it only with your team. Visit once online to save the app for offline use. Reset restores the sample team and clears the current replies.'],
]
export function HelpPage({ back }: { back(): void }) {
  return <section className="help-page fade-up">
    <button className="back" onClick={back}><Icon name="back"/>Back to planner</button>
    <h1>Help & shortcuts</h1>
    <div className="help-grid">
      <article className="glass">{topics.map(([title, text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}</article>
      <article className="glass"><h2>Keyboard shortcuts</h2><Keys/></article>
    </div>
  </section>
}
