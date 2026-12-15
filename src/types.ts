export type Work = { start: number; end: number }; // minutes from local midnight, 0..1440, start < end

export type Person = {
  id: string; // crypto.randomUUID()
  name: string; // "Alex"
  city: string; // "San Francisco"
  tz: string; // IANA zone, "America/Los_Angeles"
  color: string; // one of COLORS in defaults.ts
  work: Work; // { start: 540, end: 1020 } = 09:00-17:00
  flexible: boolean; // true = available at any hour
};

export type Availability = "full" | "partial" | "none";

export type Segment = { from: number; to: number }; // on the 0..1440 strip of MY day; from < to; a wrapped bar becomes two segments

export type AppState = {
  people: Person[];
  start: number; // window start in minutes 0..1439 on MY day
  duration: number; // 30 | 45 | 60 | 90 | 120 | 180, or any 15-minute step 15..480 while resizing
};

export type Reply = { name: string; start: number; duration: number };
export type UrlState = { state: AppState; replies: Reply[]; ask: boolean };
