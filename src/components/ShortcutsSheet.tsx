import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const SHORTCUTS: { keys: ReactNode; description: string }[] = [
  {
    keys: (
      <>
        <kbd className="keycap">←</kbd>
        <kbd className="keycap">→</kbd>
      </>
    ),
    description: "Move 15 minutes",
  },
  {
    keys: (
      <>
        <kbd className="keycap">Shift</kbd>
        <span>+</span>
        <kbd className="keycap">←</kbd>
        <kbd className="keycap">→</kbd>
      </>
    ),
    description: "Change length",
  },
  {
    keys: <kbd className="keycap">F</kbd>,
    description: "Find best time",
  },
  {
    keys: <kbd className="keycap">T</kbd>,
    description: "Copy times",
  },
  {
    keys: <kbd className="keycap">L</kbd>,
    description: "Copy link",
  },
  {
    keys: <kbd className="keycap">R</kbd>,
    description: "Ask for replies",
  },
  {
    keys: <kbd className="keycap">C</kbd>,
    description: "Add to calendar",
  },
  {
    keys: (
      <>
        <kbd className="keycap">1</kbd>
        <span>–</span>
        <kbd className="keycap">6</kbd>
      </>
    ),
    description: "Pick a length",
  },
  {
    keys: <kbd className="keycap">?</kbd>,
    description: "Toggle this sheet",
  },
  {
    keys: <kbd className="keycap">Esc</kbd>,
    description: "Close",
  },
];

export function ShortcutsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [render, setRender] = useState(open);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    let raf = 0;
    if (open) {
      setRender(true);
      raf = window.requestAnimationFrame(() => setShown(true));
    } else {
      setShown(false);
      timer = window.setTimeout(() => setRender(false), 260);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [open]);

  if (!render) return null;

  return (
    <>
      <div
        className={`sheet-backdrop${shown ? " open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`sheet-panel${shown ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Shortcuts"
      >
        <div className="sheet-head">
          <h2 className="sheet-title">Shortcuts</h2>
          <button type="button" className="sheet-close" aria-label="Close shortcuts" onClick={onClose} autoFocus>
            ×
          </button>
        </div>
        <div className="sheet-body">
          <ul className="sheet-list">
            {SHORTCUTS.map((item) => (
              <li className="sheet-row" key={item.description}>
                <span className="sheet-keys">{item.keys}</span>
                <span className="sheet-desc">{item.description}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </>
  );
}
