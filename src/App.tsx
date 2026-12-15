import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { AppState, Person, Reply, UrlState } from "./types";
import { TopBar } from "./components/TopBar";
import { Timeline } from "./components/Timeline";
import { PersonCard } from "./components/PersonCard";
import { CitySearch } from "./components/CitySearch";
import { Toast } from "./components/Toast";
import { ShortcutsSheet } from "./components/ShortcutsSheet";
import { Confetti } from "./components/Confetti";
import { copyTextToClipboard } from "./components/CopyButton";
import { useNow } from "./hooks/useNow";
import { usePersistedState } from "./hooks/usePersistedState";
import { DAY, hmRange, localMidnight, mod } from "./lib/time";
import { scoreOf } from "./lib/availability";
import { findBestTime } from "./lib/best";
import { summaryText } from "./lib/format";
import { decodeState, encodeState, shareUrl } from "./lib/share";
import { buildIcs } from "./lib/ics";
import { listTeams, saveTeam } from "./lib/teams";
import type { Team } from "./lib/teams";
import { commonWindow } from "./lib/replies";
import { COLORS, DURATIONS, STORAGE_KEY, defaultState } from "./lib/defaults";
import type { Place } from "./lib/cities";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function loadBoot(): UrlState {
  const fromHash = decodeState(location.hash);
  if (fromHash) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fromHash.state));
    } catch {
      // Ignore storage failures; the hash state is used directly below.
    }
    return fromHash;
  }
  return { state: defaultState(), replies: [], ask: false };
}

function replySegments(reply: Reply): { from: number; to: number }[] {
  const s = mod(reply.start);
  const e = s + reply.duration;
  if (e <= DAY) return [{ from: s, to: e }];
  return [
    { from: s, to: DAY },
    { from: 0, to: e - DAY },
  ];
}

function RepliesPanel({
  replies,
  onUse,
  onRemove,
}: {
  replies: Reply[];
  onUse: (common: { start: number; duration: number }) => void;
  onRemove: (index: number) => void;
}) {
  const common = commonWindow(replies);
  return (
    <section className="replies-panel reveal" style={{ animationDelay: "90ms" }} aria-label="Replies">
      <div className="replies-head">
        <span className="replies-title">Replies</span>
        <span className="section-count">{replies.length}</span>
      </div>
      <div className="replies-list">
        {replies.map((reply, index) => (
          <div className="reply-row-wrap" key={`${reply.name}-${index}-${reply.start}-${reply.duration}`}>
            <div className="reply-row">
              <span className="reply-name">{reply.name}</span>
              <div className="reply-track">
                {replySegments(reply).map((seg, segIndex) => (
                  <div
                    key={`${seg.from}-${seg.to}-${segIndex}`}
                    className="reply-bar"
                    style={{
                      left: `${(seg.from / DAY) * 100}%`,
                      width: `${((seg.to - seg.from) / DAY) * 100}%`,
                    }}
                  />
                ))}
              </div>
              <span className="reply-time num">{hmRange(reply.start, reply.start + reply.duration)}</span>
              <button
                type="button"
                className="reply-remove"
                aria-label={`Remove reply from ${reply.name}`}
                onClick={() => onRemove(index)}
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
      {common ? (
        <div className="common-row ok">
          <span>
            Everyone who replied is free {hmRange(common.start, common.start + common.duration)}
          </span>
          <button type="button" className="btn-ghost common-btn" onClick={() => onUse(common)}>
            Use this time
          </button>
        </div>
      ) : (
        <div className="common-row warn">No time works for everyone who replied. Try Find best time.</div>
      )}
    </section>
  );
}

export default function App() {
  const bootRef = useRef<UrlState | null>(null);
  const boot = bootRef.current ?? loadBoot();
  bootRef.current = boot;

  const [state, setState] = usePersistedState<AppState>(STORAGE_KEY, () => boot.state);
  const [replies, setReplies] = useState<Reply[]>(boot.replies);
  const [ask, setAsk] = useState<boolean>(boot.ask);

  const now = useNow(1000);
  const t0 = useMemo(() => localMidnight(), []);

  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastSeq = useRef(0);
  const [staggerCards, setStaggerCards] = useState(true);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [teamName, setTeamName] = useState("Team 1");
  const [teams, setTeams] = useState<Team[]>(() => listTeams());
  const teamControlsRef = useRef<HTMLDivElement | null>(null);

  const [confetti, setConfetti] = useState<{ id: number; from: { x: number; y: number } } | null>(null);
  const confettiSeq = useRef(0);

  const [replyName, setReplyName] = useState<string>(() => {
    try {
      return localStorage.getItem("overlap:name") ?? "";
    } catch {
      return "";
    }
  });

  const showToast = (text: string) => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, text });
  };

  const addPerson = (person: Person) => {
    setState((current) => ({ ...current, people: [...current.people, person] }));
  };

  const updatePerson = (id: string, patch: Partial<Person>) => {
    setState((current) => ({
      ...current,
      people: current.people.map((person) =>
        person.id === id
          ? { ...person, ...patch, work: patch.work ? { ...patch.work } : person.work }
          : person,
      ),
    }));
  };

  const removePerson = (id: string) => {
    setState((current) => ({
      ...current,
      people: current.people.filter((person) => person.id !== id),
    }));
  };

  const setStart = (min: number) => {
    setState((current) => ({ ...current, start: mod(Math.round(min / 15) * 15) }));
  };

  const setDuration = (duration: number) => {
    setState((current) => ({
      ...current,
      duration: clamp(Math.round(duration / 15) * 15, 15, 480),
    }));
  };

  const setWindow = (nextStart: number, nextDuration: number) => {
    setState((current) => ({
      ...current,
      start: mod(Math.round(nextStart / 15) * 15),
      duration: clamp(Math.round(nextDuration / 15) * 15, 15, 480),
    }));
  };

  const handleReset = () => {
    setState(defaultState());
    setReplies([]);
    setAsk(false);
    setAddOpen(false);
    setSaveOpen(false);
    showToast("Reset to the sample team");
  };

  const fireConfetti = (x: number, y: number) => {
    confettiSeq.current += 1;
    setConfetti({ id: confettiSeq.current, from: { x, y } });
  };

  const handleFindBest = (source?: { x: number; y: number }) => {
    const best = findBestTime(state.people, state.duration, t0);
    setStart(best);
    const score = scoreOf(state.people, best, state.duration, t0);
    if (score.total > 0 && score.full === score.total) {
      const from = source ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.35 };
      fireConfetti(from.x, from.y);
      showToast("Best time found");
    } else {
      showToast("Closest time found");
    }
  };

  const handleCopyTimes = async () => {
    const ok = await copyTextToClipboard(summaryText(state, t0));
    if (ok) showToast("Times copied");
  };

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(shareUrl({ state, replies, ask: false }));
    if (ok) showToast("Link copied");
  };

  const handleAskReplies = async () => {
    const ok = await copyTextToClipboard(shareUrl({ state, replies, ask: true }));
    if (ok) showToast("Reply link copied. Send it to your team.");
  };

  const handleAddToCalendar = () => {
    const ics = buildIcs(state, t0);
    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "overlap-meeting.ics";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Calendar file ready");
  };

  const handleSendReply = async () => {
    const name = replyName.trim() || "Guest";
    const reply: Reply = { name, start: state.start, duration: state.duration };
    const nextReplies = [...replies.filter((item) => item.name !== reply.name), reply];
    setReplies(nextReplies);
    setAsk(false);
    const url = shareUrl({ state, replies: nextReplies, ask: false });

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Overlap", text: "My best time for the meeting", url });
        return;
      } catch (error) {
        const aborted =
          typeof error === "object" &&
          error !== null &&
          "name" in error &&
          (error as { name?: unknown }).name === "AbortError";
        if (aborted) return;
      }
    }

    const ok = await copyTextToClipboard(url);
    if (ok) showToast("Reply link copied. Send it back to the organiser.");
  };

  const handleRemovePerson = (person: Person) => {
    removePerson(person.id);
    showToast(`Removed ${person.name}`);
  };

  const nextColor =
    COLORS.find((color) => !state.people.some((person) => person.color === color)) ??
    COLORS[state.people.length % COLORS.length];

  const handleAddClick = () => {
    if (state.people.length >= 8) {
      showToast("Eight people is plenty");
      return;
    }
    setAddOpen(true);
  };

  const handleAddPick = (place: Place) => {
    if (state.people.length >= 8) {
      setAddOpen(false);
      showToast("Eight people is plenty");
      return;
    }
    addPerson({
      id: crypto.randomUUID(),
      name: place.label,
      city: place.label,
      tz: place.tz,
      color: nextColor,
      work: { start: 540, end: 1020 },
      flexible: false,
    });
    setAddOpen(false);
    showToast(`Added ${place.label}`);
  };

  const toggleSavePopover = () => {
    if (!saveOpen) {
      setTeamName(`Team ${teams.length + 1}`);
      setSaveOpen(true);
    } else {
      setSaveOpen(false);
    }
  };

  const handleSaveTeam = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveTeam(teamName, state.people);
    setTeams(listTeams());
    setSaveOpen(false);
    showToast("Team saved");
  };

  const handleLoadTeam = (event: ChangeEvent<HTMLSelectElement>) => {
    const id = event.target.value;
    if (!id) return;
    const team = teams.find((item) => item.id === id);
    if (!team) return;
    const people: Person[] = team.people.map((person) => ({
      ...person,
      id: crypto.randomUUID(),
      work: { ...person.work },
    }));
    setState((current) => ({ ...current, people }));
    showToast(`Loaded ${team.name}`);
  };

  useEffect(() => {
    const ws: UrlState = { state, replies, ask };
    try {
      window.history.replaceState(null, "", "#s=" + encodeState(ws));
    } catch {
      // History can be restricted in sandboxed frames.
    }
  }, [state, replies, ask]);

  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeState(window.location.hash);
      if (!decoded) return;
      setState(decoded.state);
      setReplies(decoded.replies);
      setAsk(decoded.ask);
      if (decoded.ask) {
        setAddOpen(false);
        setSaveOpen(false);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [setState]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => setStaggerCards(false), 1000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("overlap:name", replyName);
    } catch {
      // Ignore storage failures.
    }
  }, [replyName]);

  useEffect(() => {
    if (!saveOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const root = teamControlsRef.current;
      if (root && event.target instanceof Node && !root.contains(event.target)) {
        setSaveOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [saveOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || target.isContentEditable) return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key;

      if (key === "Escape") {
        if (sheetOpen) setSheetOpen(false);
        else if (addOpen) setAddOpen(false);
        else if (saveOpen) setSaveOpen(false);
        return;
      }

      if (key === "ArrowLeft" || key === "ArrowRight") {
        event.preventDefault();
        const dir = key === "ArrowRight" ? 1 : -1;
        if (event.shiftKey) {
          setState((current) => ({
            ...current,
            duration: clamp(Math.round((current.duration + dir * 15) / 15) * 15, 15, 480),
          }));
        } else {
          setState((current) => ({
            ...current,
            start: mod(Math.round((current.start + dir * 15) / 15) * 15),
          }));
        }
        return;
      }

      if (key === "f" || key === "F") {
        if (ask) void handleSendReply();
        else handleFindBest();
        return;
      }
      if (key === "t" || key === "T") {
        void handleCopyTimes();
        return;
      }
      if (key === "l" || key === "L") {
        void handleCopyLink();
        return;
      }
      if (key === "r" || key === "R") {
        void handleAskReplies();
        return;
      }
      if (key === "c" || key === "C") {
        handleAddToCalendar();
        return;
      }
      if (key.length === 1 && key >= "1" && key <= "6") {
        const picked = DURATIONS[Number(key) - 1];
        if (picked !== undefined) setDuration(picked);
        return;
      }
      if (key === "?") {
        setSheetOpen((value) => !value);
        return;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const atLimit = state.people.length >= 8;

  return (
    <div className="min-h-screen">
      <TopBar onOpenShortcuts={() => setSheetOpen(true)} onReset={handleReset} />

      <main className="mx-auto w-full max-w-[1120px] px-4 pb-24 sm:px-6">
        <div className="hero reveal">
          <h1 className="hero-title">Find the hour that works for everyone.</h1>
          <p className="hero-sub">
            Drag the window. Watch <span style={{ color: "var(--color-text)" }}>the world wake up.</span>
          </p>
        </div>

        {ask && (
          <div className="reply-banner reveal" role="region" aria-label="Reply mode">
            <div className="reply-banner-body">
              <div className="reply-banner-text">
                Pick your best time. Drag the window to the hour that suits you, then press Send my reply.
              </div>
              <input
                className="reply-name-input"
                aria-label="Your name"
                placeholder="Your name"
                value={replyName}
                onChange={(event) => setReplyName(event.target.value)}
                autoComplete="name"
              />
            </div>
            <button
              type="button"
              className="reply-banner-close"
              aria-label="Close reply mode"
              onClick={() => setAsk(false)}
            >
              ×
            </button>
          </div>
        )}

        <Timeline
          state={state}
          replies={replies}
          t0={t0}
          now={now}
          replyMode={ask}
          onDurationChange={setDuration}
          onWindowChange={setWindow}
          onFindBest={handleFindBest}
          onSendReply={() => {
            void handleSendReply();
          }}
          onToast={showToast}
          onAddToCalendar={handleAddToCalendar}
        />

        {!ask && replies.length > 0 && (
          <RepliesPanel
            replies={replies}
            onUse={(common) => {
              setState((current) => ({ ...current, start: common.start, duration: common.duration }));
              showToast("Window moved");
            }}
            onRemove={(index) => setReplies((current) => current.filter((_, i) => i !== index))}
          />
        )}

        <section className="people-section reveal" style={{ animationDelay: "120ms" }} aria-label="People">
          <div className="section-head">
            <span className="section-title">People</span>
            <span className="section-count">{state.people.length}</span>
            {!ask && (
              <div className="team-controls" ref={teamControlsRef}>
                {teams.length > 0 && (
                  <select
                    className="team-select"
                    aria-label="Load a team"
                    value=""
                    onChange={handleLoadTeam}
                  >
                    <option value="">Load a team…</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                )}
                <button type="button" className="btn-ghost" onClick={toggleSavePopover}>
                  Save team
                </button>
                {saveOpen && (
                  <form className="team-popover" onSubmit={handleSaveTeam}>
                    <input
                      className="team-input"
                      aria-label="Team name"
                      value={teamName}
                      onChange={(event) => setTeamName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.preventDefault();
                          event.stopPropagation();
                          setSaveOpen(false);
                        }
                      }}
                      autoFocus
                    />
                    <div className="team-actions">
                      <button type="submit" className="btn-lime">
                        Save
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {!ask && (
            <div className="people-grid">
              {state.people.map((person, index) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  enterDelayMs={staggerCards ? 180 + Math.min(index, 7) * 60 : 0}
                  now={now}
                  t0={t0}
                  start={state.start}
                  duration={state.duration}
                  replyMode={ask}
                  onChange={(patch) => updatePerson(person.id, patch)}
                  onRemove={handleRemovePerson}
                />
              ))}
              <button
                type="button"
                className="add-card"
                data-limit={atLimit ? "true" : undefined}
                title={atLimit ? "Eight people is plenty" : undefined}
                onClick={handleAddClick}
              >
                + Add person
              </button>
            </div>
          )}
        </section>
      </main>

      {addOpen && !ask && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAddOpen(false);
          }}
        >
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-person-title"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="add-person-title" className="modal-title" style={{ margin: 0 }}>
                Who are you meeting?
              </h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close city search"
                onClick={() => setAddOpen(false)}
              >
                ×
              </button>
            </div>
            <CitySearch autoFocus onPick={handleAddPick} onClose={() => setAddOpen(false)} />
          </div>
        </div>
      )}

      <Toast toast={toast} />
      <ShortcutsSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
      <Confetti
        key={confetti?.id ?? 0}
        fire={confetti !== null}
        from={confetti?.from ?? { x: 0, y: 0 }}
      />
    </div>
  );
}
