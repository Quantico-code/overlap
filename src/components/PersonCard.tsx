import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { Person } from "../types";
import { COLORS, WORK_PRESETS } from "../lib/defaults";
import { statusFor } from "../lib/availability";
import { DAY, clockNow, hm, shiftMinutes } from "../lib/time";
import { formatOffset } from "../lib/format";
import { CitySearch } from "./CitySearch";
import { Icon } from "./CopyButton";

const TIME_OPTIONS = Array.from({ length: 49 }, (_, index) => index * 30);

function optionLabel(value: number): string {
  return value === DAY ? "24:00" : hm(value);
}

type PersonCardProps = {
  person: Person;
  enterDelayMs: number;
  now: Date;
  t0: Date;
  start: number;
  duration: number;
  replyMode: boolean;
  onChange: (patch: Partial<Person>) => void;
  onRemove: (person: Person) => void;
};

export function PersonCard({
  person,
  enterDelayMs,
  now,
  t0,
  start,
  duration,
  replyMode,
  onChange,
  onRemove,
}: PersonCardProps) {
  const [cityOpen, setCityOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ left: 0, top: 0 });
  const [removing, setRemoving] = useState(false);
  const cardRef = useRef<HTMLElement | null>(null);
  const removeTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (removeTimer.current !== null) window.clearTimeout(removeTimer.current);
    };
  }, []);

  const status = statusFor(person, start, duration, t0);
  const statusText = status === "full" ? "At work" : status === "partial" ? "Partly" : "Asleep";
  const statusColor =
    status === "full" ? "var(--color-ok)" : status === "partial" ? "var(--color-warn)" : "var(--color-mute)";

  const cycleColor = () => {
    const current = COLORS.indexOf(person.color);
    const next = COLORS[(current + 1 + COLORS.length) % COLORS.length];
    onChange({ color: next });
  };

  const openCity = () => {
    if (cityOpen) return;
    const card = cardRef.current;
    if (!card) {
      setCityOpen(true);
      return;
    }
    const rect = card.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 32);
    let left = rect.left;
    if (left + width > window.innerWidth - 16) left = window.innerWidth - 16 - width;
    left = Math.max(16, left);
    setPopoverPos({ left: left - rect.left, top: rect.bottom - rect.top + 8 });
    setCityOpen(true);
  };

  const handleStart = (event: ChangeEvent<HTMLSelectElement>) => {
    const picked = Number(event.target.value);
    let nextStart = picked;
    let nextEnd = person.work.end;
    if (nextEnd <= picked) {
      nextEnd = Math.min(picked + 60, 1440);
      nextStart = Math.min(picked, 1380);
    }
    onChange({ work: { start: nextStart, end: nextEnd } });
  };

  const handleEnd = (event: ChangeEvent<HTMLSelectElement>) => {
    let picked = Number(event.target.value);
    let nextStart = person.work.start;
    if (picked <= nextStart) {
      picked = Math.min(nextStart + 60, 1440);
      nextStart = Math.min(nextStart, 1380);
    }
    onChange({ work: { start: nextStart, end: picked } });
  };

  const handleRemove = () => {
    if (removing) return;
    setRemoving(true);
    removeTimer.current = window.setTimeout(() => {
      removeTimer.current = null;
      onRemove(person);
    }, 160);
  };

  const delay = removing ? "0ms" : `${enterDelayMs}ms`;

  return (
    <article
      ref={cardRef}
      className={`person-card card-enter${removing ? " removing" : ""}`}
      style={{ animationDelay: delay }}
    >
      <div className="card-top">
        <button
          type="button"
          className="card-dot-btn"
          aria-label={`Change colour for ${person.name || "this person"}`}
          onClick={cycleColor}
        >
          <span className="card-dot" style={{ background: person.color }} />
        </button>
        <input
          className="card-name"
          aria-label="Name"
          value={person.name}
          onChange={(event) => onChange({ name: event.target.value })}
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      <div className="card-city-row">
        <button
          type="button"
          className="card-city-btn"
          aria-label={`City for ${person.name || "this person"}: ${person.city || "none"}`}
          aria-expanded={cityOpen}
          onClick={openCity}
        >
          <span className="card-city-name">{person.city || "Pick a city"}</span>
          <Icon name="chevron-down" size={12} />
        </button>
        {cityOpen && (
          <div className="city-popover" style={{ left: popoverPos.left, top: popoverPos.top }}>
            <CitySearch
              autoFocus
              onPick={(place) => {
                onChange({ city: place.city, tz: place.tz });
                setCityOpen(false);
              }}
              onClose={() => setCityOpen(false)}
            />
          </div>
        )}
      </div>

      <div className="card-meta num">
        {clockNow(person.tz, now)} · {formatOffset(shiftMinutes(person.tz, t0))}
      </div>

      <div className="card-hours">
        <div className={`card-hours-selects${person.flexible ? " disabled" : ""}`}>
          <select
            className="hr-select"
            aria-label="Work start"
            value={person.work.start}
            onChange={handleStart}
            disabled={person.flexible}
          >
            {TIME_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {optionLabel(value)}
              </option>
            ))}
          </select>
          <span className="hr-dash">–</span>
          <select
            className="hr-select"
            aria-label="Work end"
            value={person.work.end}
            onChange={handleEnd}
            disabled={person.flexible}
          >
            {TIME_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {optionLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="flex-toggle"
          role="switch"
          aria-checked={person.flexible}
          aria-label={`Flexible hours for ${person.name || "this person"}`}
          onClick={() => onChange({ flexible: !person.flexible })}
        >
          <span className={`switch${person.flexible ? " on" : ""}`}>
            <span className="switch-knob" />
          </span>
          Flexible
        </button>
      </div>

      <div className="card-presets">
        {WORK_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="preset-chip"
            onClick={() => onChange({ work: { start: preset.start, end: preset.end } })}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="card-foot">
        <span className="card-status" style={{ color: statusColor }}>
          {statusText}
        </span>
        {!replyMode && (
          <button
            type="button"
            className="card-remove"
            aria-label={`Remove ${person.name || "person"}`}
            onClick={handleRemove}
            disabled={removing}
          >
            ×
          </button>
        )}
      </div>
    </article>
  );
}
