import { Icon } from './Icon'
import { dateLabelAt, dateValue, myTz, offset, utcLabel, minute } from '../lib/time'
import { zoneLabel } from '../lib/cities'

export function TopBar({ onShortcuts, onReset, help, toggleHelp }: { onShortcuts(): void; onReset(): void; help: boolean; toggleHelp(): void }) {
  return <header className="topbar">
    <div className="brand"><svg width="44" height="38" viewBox="0 0 48 40" fill="none" aria-hidden="true">
      <defs><linearGradient id="blue" x2=".8" y2="1"><stop stopColor="#acfcff"/><stop offset="1" stopColor="#35b2ff"/></linearGradient>
        <linearGradient id="purple" x2="0" y2="1"><stop stopColor="#e2c9ff"/><stop offset="1" stopColor="#9271ff"/></linearGradient></defs>
      <g transform="rotate(-32 24 20)" strokeWidth="4.5"><circle cx="17" cy="20" r="13" stroke="url(#blue)"/><circle cx="31" cy="20" r="13" stroke="url(#purple)"/><path d="M17 7a13 13 0 0 1 13 13" stroke="url(#blue)"/></g>
    </svg>Overlap</div>
    <nav>
      <button aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={onShortcuts}><Icon name="keyboard" size={20}/><span>Shortcuts</span><kbd>?</kbd></button>
      <button onClick={toggleHelp} aria-label={help ? 'Back to planner' : 'Help'}><Icon name={help ? 'back' : 'help'}/><span>{help ? 'Planner' : 'Help'}</span></button>
      {!help && <button onClick={onReset} title="Reset to sample team" aria-label="Reset"><Icon name="reset"/></button>}
    </nav>
  </header>
}

export function PlannerHeading({ start, change }: { start: number; change(date: string | number): void }) {
  const zone = myTz(), today = dateValue(minute())
  return <div className="heading fade-up">
    <div><h1>Meeting planner</h1>
      <p title={zone}><Icon name="globe" size={16}/>{zoneLabel(zone)} <span>·</span> {utcLabel(offset(zone, start))}</p>
    </div>
    <div className="date-nav">
      {today !== dateValue(start) && <button className="today" onClick={() => change(today)}>Today</button>}
      <div className="glass date-box">
        <button aria-label="Previous day" title="Previous day ([)" onClick={() => change(-1)}><Icon name="left"/></button>
        <label><Icon name="calendar" size={17}/>{dateLabelAt(zone, start)}
          <input aria-label="Meeting date" type="date" value={dateValue(start)} min="1900-01-01" max="2099-12-31"
            onChange={e => { if (e.target.value && e.target.validity.valid) change(e.target.value) }}/>
        </label>
        <button aria-label="Next day" title="Next day (])" onClick={() => change(1)}><Icon name="right"/></button>
      </div>
    </div>
  </div>
}
