import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { searchPlaces } from "../lib/cities";
import type { Place } from "../lib/cities";
import { clockNow } from "../lib/time";
import { Icon } from "./CopyButton";

type CitySearchProps = {
  autoFocus?: boolean;
  onPick: (place: Place) => void;
  onClose: () => void;
  placeholder?: string;
};

export function CitySearch({
  autoFocus,
  onPick,
  onClose,
  placeholder = "Search a city or time zone",
}: CitySearchProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();
  const results = useMemo(() => searchPlaces(query, 8), [query]);
  const now = new Date();

  useEffect(() => {
    setSelected(0);
  }, [query]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const root = rootRef.current;
      if (root && event.target instanceof Node && !root.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [onClose]);

  useEffect(() => {
    rowRefs.current[selected]?.scrollIntoView({ block: "nearest" });
  }, [selected, query]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.length > 0) setSelected((value) => (value + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) setSelected((value) => (value - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const pick = results[selected];
      if (pick) onPick(pick);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  return (
    <div className="cs-root" ref={rootRef}>
      <div className="cs-input-wrap">
        <span className="cs-icon">
          <Icon name="search" size={16} />
        </span>
        <input
          ref={inputRef}
          className="cs-input"
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={results.length > 0 ? `${listId}-opt-${selected}` : undefined}
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="cs-list" id={listId} role="listbox" aria-label="Places">
        {results.length === 0 && <div className="cs-empty">No city or time zone found.</div>}
        {results.map((place, index) => (
          <button
            key={`${place.tz}-${place.label}-${index}`}
            ref={(el) => {
              rowRefs.current[index] = el;
            }}
            id={`${listId}-opt-${index}`}
            type="button"
            role="option"
            aria-selected={index === selected}
            className={`cs-row${index === selected ? " selected" : ""}`}
            onMouseEnter={() => setSelected(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(place)}
          >
            <span className="cs-row-main">
              <span className="cs-row-label">{place.label}</span>
              <span className="cs-row-sub">{place.sub}</span>
            </span>
            <span className="cs-row-time num">{clockNow(place.tz, now)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
