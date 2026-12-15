import { DURATIONS } from "../lib/defaults";
import { shortDuration } from "../lib/format";

export function DurationChips({
  value,
  onChange,
}: {
  value: number;
  onChange: (duration: number) => void;
}) {
  return (
    <div className="chips-row" role="group" aria-label="Meeting length">
      {DURATIONS.map((duration) => (
        <button
          key={duration}
          type="button"
          className="chip"
          aria-pressed={value === duration}
          onClick={() => onChange(duration)}
        >
          {shortDuration(duration)}
        </button>
      ))}
    </div>
  );
}
