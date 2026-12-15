import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { DAY, hmRange, mod } from "../lib/time";
import { DURATIONS } from "../lib/defaults";

type DragMode = "move" | "left" | "right";

type PendingWindow = { start: number; duration: number };

type DragState = {
  pointerId: number;
  mode: DragMode;
  startX: number;
  lastX: number;
  lastY: number;
  startState: { start: number; duration: number };
  trackWidthPx: number;
  moved: boolean;
  pending: PendingWindow | null;
  rafId: number | null;
  captureEl: HTMLElement | null;
};

type MeetingWindowProps = {
  start: number;
  duration: number;
  trackRef: { current: HTMLDivElement | null };
  onChange: (start: number, duration: number) => void;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeNext(drag: DragState, deltaMin: number): PendingWindow {
  const { start: s0, duration: d0 } = drag.startState;

  if (drag.mode === "move") {
    const raw = mod(s0 + deltaMin);
    return { start: mod(Math.round(raw / 15) * 15), duration: d0 };
  }

  if (drag.mode === "right") {
    let nextDur = clamp(Math.round((d0 + deltaMin) / 15) * 15, 15, 480);
    let closest = nextDur;
    let bestDiff = Infinity;
    for (const candidate of DURATIONS) {
      const diff = Math.abs(nextDur - candidate);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = candidate;
      }
    }
    if (bestDiff <= 8) nextDur = closest;
    return { start: s0, duration: clamp(nextDur, 15, 480) };
  }

  const rawDur = d0 - deltaMin;
  const clamped = clamp(rawDur, 15, 480);
  const nextDur = clamp(Math.round(clamped / 15) * 15, 15, 480);
  const change = d0 - nextDur;
  return { start: mod(s0 + change), duration: nextDur };
}

export function MeetingWindow({ start, duration, trackRef, onChange }: MeetingWindowProps) {
  const [dragging, setDragging] = useState(false);
  const [ripple, setRipple] = useState<{ id: number; left: number; top: number } | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  const dragRef = useRef<DragState | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const rippleTimer = useRef<number | null>(null);
  const rippleId = useRef(0);
  const propsRef = useRef({ start, duration, trackRef, onChange });
  propsRef.current = { start, duration, trackRef, onChange };

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => setTrackWidth(el.getBoundingClientRect().width);
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [trackRef]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      if (rippleTimer.current !== null) window.clearTimeout(rippleTimer.current);
    };
  }, []);

  const beginDrag = (event: ReactPointerEvent<HTMLElement>, mode: DragMode) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (dragRef.current) return;
    event.preventDefault();
    event.stopPropagation();

    const el = event.currentTarget;
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is optional; the window listeners still track the drag.
    }
    const piece = el.closest(".window-piece") as HTMLElement | null;
    (piece ?? el).focus({ preventScroll: true });

    const layer = propsRef.current.trackRef.current;
    const trackWidthPx = Math.max(1, layer?.getBoundingClientRect().width ?? 1);

    const drag: DragState = {
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      lastX: event.clientX,
      lastY: event.clientY,
      startState: { start: propsRef.current.start, duration: propsRef.current.duration },
      trackWidthPx,
      moved: false,
      pending: null,
      rafId: null,
      captureEl: el,
    };
    dragRef.current = drag;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const current = dragRef.current;
      if (!current || ev.pointerId !== current.pointerId) return;
      current.lastX = ev.clientX;
      current.lastY = ev.clientY;
      const dx = ev.clientX - current.startX;
      if (Math.abs(dx) > 4) current.moved = true;
      const deltaMin = (dx / current.trackWidthPx) * DAY;
      current.pending = computeNext(current, deltaMin);

      if (current.rafId === null) {
        current.rafId = window.requestAnimationFrame(() => {
          const active = dragRef.current;
          if (!active) return;
          active.rafId = null;
          const next = active.pending;
          if (next) {
            active.pending = null;
            propsRef.current.onChange(next.start, next.duration);
          }
        });
      }
    };

    const removeListeners = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    const onUp = (ev: PointerEvent) => {
      const current = dragRef.current;
      if (!current || ev.pointerId !== current.pointerId) return;
      if (ev.type === "pointerup") {
        current.lastX = ev.clientX;
        current.lastY = ev.clientY;
      }

      if (current.rafId !== null) {
        window.cancelAnimationFrame(current.rafId);
        current.rafId = null;
      }
      const next = current.pending;
      current.pending = null;
      if (next) propsRef.current.onChange(next.start, next.duration);

      try {
        if (current.captureEl?.hasPointerCapture(current.pointerId)) {
          current.captureEl.releasePointerCapture(current.pointerId);
        }
      } catch {
        // Ignore a lost capture.
      }

      dragRef.current = null;
      cleanupRef.current = null;
      removeListeners();
      setDragging(false);

      const layerEl = propsRef.current.trackRef.current;
      if (layerEl && ev.type !== "pointercancel") {
        const rect = layerEl.getBoundingClientRect();
        rippleId.current += 1;
        setRipple({
          id: rippleId.current,
          left: current.lastX - rect.left,
          top: current.lastY - rect.top,
        });
        if (rippleTimer.current !== null) window.clearTimeout(rippleTimer.current);
        rippleTimer.current = window.setTimeout(() => {
          setRipple(null);
          rippleTimer.current = null;
        }, 400);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    cleanupRef.current = () => {
      removeListeners();
      const current = dragRef.current;
      if (current?.rafId !== null && current?.rafId !== undefined) {
        window.cancelAnimationFrame(current.rafId);
      }
      dragRef.current = null;
    };
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Home") {
      event.preventDefault();
      event.stopPropagation();
      onChange(0, duration);
    } else if (event.key === "End") {
      event.preventDefault();
      event.stopPropagation();
      onChange(1425, duration);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      event.stopPropagation();
      onChange(start, clamp(duration + 30, 15, 480));
    } else if (event.key === "PageDown") {
      event.preventDefault();
      event.stopPropagation();
      onChange(start, clamp(duration - 30, 15, 480));
    }
  };

  const end = start + duration;
  const wrapped = end > DAY;
  const pieces = wrapped
    ? [
        { key: "a", from: start, to: DAY, label: true, leftHandle: true, rightHandle: false, slider: true },
        {
          key: "b",
          from: 0,
          to: end - DAY,
          label: false,
          leftHandle: false,
          rightHandle: true,
          slider: false,
        },
      ]
    : [{ key: "a", from: start, to: end, label: true, leftHandle: true, rightHandle: true, slider: true }];

  const startPx = (start / DAY) * trackWidth;
  const endPx = (end / DAY) * trackWidth;
  let labelPin: "left" | "right" | "center" = "center";
  if (trackWidth > 0) {
    if (startPx < 120) labelPin = "left";
    else if (endPx > trackWidth - 120) labelPin = "right";
  }
  const labelStyle: CSSProperties =
    labelPin === "left"
      ? { left: 8 }
      : labelPin === "right"
        ? { right: 8 }
        : { left: "50%", transform: "translateX(-50%)" };
  const labelText = dragging
    ? `${hmRange(start, start + duration)} · ${duration}m`
    : hmRange(start, start + duration);

  const pieceStyle = (from: number, to: number): CSSProperties => ({
    left: `${(from / DAY) * 100}%`,
    width: `${((to - from) / DAY) * 100}%`,
    transform: dragging ? "scale(1.015)" : "scale(1)",
    transition: dragging
      ? "none"
      : "left 260ms cubic-bezier(0.34, 1.56, 0.64, 1), width 260ms cubic-bezier(0.34, 1.56, 0.64, 1), transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 180ms ease, background-color 180ms ease",
  });

  return (
    <div className="meeting-window-root" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {pieces.map((piece) => (
        <div
          key={piece.key}
          className={`window-piece${dragging ? " dragging" : ""}`}
          style={pieceStyle(piece.from, piece.to)}
          onPointerDown={(event) => beginDrag(event, "move")}
          onKeyDown={piece.slider ? handleKeyDown : undefined}
          {...(piece.slider
            ? {
                role: "slider",
                tabIndex: 0,
                "aria-label": "Meeting window",
                "aria-valuemin": 0,
                "aria-valuemax": 1440,
                "aria-valuenow": start,
                "aria-valuetext": hmRange(start, start + duration),
              }
            : {})}
        >
          {piece.leftHandle && (
            <button
              type="button"
              tabIndex={-1}
              className="window-handle left"
              aria-label="Resize window"
              onPointerDown={(event) => beginDrag(event, "left")}
            >
              <span className="window-grip" />
            </button>
          )}
          {piece.rightHandle && (
            <button
              type="button"
              tabIndex={-1}
              className="window-handle right"
              aria-label="Resize window"
              onPointerDown={(event) => beginDrag(event, "right")}
            >
              <span className="window-grip" />
            </button>
          )}
          {piece.label && (
            <span className="window-label" style={labelStyle}>
              {labelText}
            </span>
          )}
        </div>
      ))}
      {ripple && (
        <span
          key={ripple.id}
          className="window-ripple"
          style={{ left: ripple.left - 8, top: ripple.top -8 }}
        />
      )}
    </div>
  );
}
