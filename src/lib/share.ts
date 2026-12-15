import type { Person, Reply, UrlState } from "../types";
import { COLORS } from "./defaults";
import { mod } from "./time";

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function encodeState(ws: UrlState): string {
  const payload = {
    v: 2,
    s: ws.state.start,
    d: ws.state.duration,
    p: ws.state.people.map((p) => [
      p.name,
      p.city,
      p.tz,
      p.work.start,
      p.work.end,
      p.flexible ? 1 : 0,
      p.color,
    ]),
    q: ws.replies.map((r) => [r.name, r.start, r.duration]),
    a: ws.ask ? 1 : 0,
  };
  const json = encodeURIComponent(JSON.stringify(payload));
  return btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeState(hash: string): UrlState | null {
  try {
    let value = hash;
    if (value.startsWith("#")) value = value.slice(1);
    if (value.startsWith("s=")) value = value.slice(2);

    let b64 = value.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    const json = decodeURIComponent(atob(b64));
    const data: unknown = JSON.parse(json);
    if (!isRecord(data)) return null;

    const version = data.v;
    if (version !== 1 && version !== 2) return null;

    const sRaw = data.s;
    const dRaw = data.d;
    const pRaw = data.p;
    if (typeof sRaw !== "number" || !Number.isFinite(sRaw) || sRaw < 0 || sRaw > 1439) return null;
    if (typeof dRaw !== "number" || !Number.isFinite(dRaw) || dRaw < 15 || dRaw > 480) return null;
    if (!Array.isArray(pRaw) || pRaw.length > 12) return null;

    const start = mod(Math.round(sRaw / 15) * 15);
    const duration = Math.min(480, Math.max(15, Math.round(dRaw / 15) * 15));

    const people: Person[] = [];
    for (const entry of pRaw) {
      if (!Array.isArray(entry)) continue;
      const nameRaw = entry[0];
      const cityRaw = entry[1];
      const tzRaw = entry[2];
      const workStartRaw = entry[3];
      const workEndRaw = entry[4];
      const flexRaw = entry[5];
      const colorRaw = entry[6];

      if (typeof tzRaw !== "string" || !isValidZone(tzRaw)) continue;
      if (
        typeof workStartRaw !== "number" ||
        !Number.isFinite(workStartRaw) ||
        typeof workEndRaw !== "number" ||
        !Number.isFinite(workEndRaw)
      ) {
        continue;
      }
      if (workStartRaw < 0 || workEndRaw > 1440 || workStartRaw >= workEndRaw) continue;

      const name = typeof nameRaw === "string" ? nameRaw.slice(0, 40) : "Guest";
      const city = typeof cityRaw === "string" ? cityRaw : "";
      const flexible = flexRaw === 1 || flexRaw === true;
      const color =
        typeof colorRaw === "string" && (COLORS as string[]).includes(colorRaw)
          ? colorRaw
          : COLORS[people.length % COLORS.length];

      people.push({
        id: crypto.randomUUID(),
        name,
        city,
        tz: tzRaw,
        color,
        work: { start: workStartRaw, end: workEndRaw },
        flexible,
      });
    }

    const replies: Reply[] = [];
    if (version === 2 && Array.isArray(data.q)) {
      for (const entry of data.q) {
        if (replies.length >= 12) break;
        if (!Array.isArray(entry)) continue;
        const [nameRaw, startRaw, durationRaw] = entry;
        if (typeof nameRaw !== "string") continue;
        const name = nameRaw.trim();
        if (name.length === 0 || name.length > 40) continue;
        if (typeof startRaw !== "number" || !Number.isFinite(startRaw) || startRaw < 0 || startRaw > 1439) continue;
        if (typeof durationRaw !== "number" || !Number.isFinite(durationRaw) || durationRaw < 15 || durationRaw > 480) {
          continue;
        }
        replies.push({ name, start: startRaw, duration: durationRaw });
      }
    }

    const ask = version === 2 && data.a === 1;
    return { state: { people, start, duration }, replies, ask };
  } catch {
    return null;
  }
}

export function shareUrl(ws: UrlState): string {
  return location.origin + location.pathname + "#s=" + encodeState(ws);
}
