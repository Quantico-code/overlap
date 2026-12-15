export type Work = { start: number; end: number }
export type Person = {
  id: string
  name: string
  city: string
  tz: string
  color: string
  work: Work
  flexible: boolean
}
export type Availability = 'full' | 'partial' | 'none'
export type Segment = { from: number; to: number }
export type Slot = { start: number; duration: number } // UTC epoch minutes, elapsed minutes
export type AppState = Slot & { people: Person[] }
export type Reply = Slot & { name: string }
export type UrlState = { state: AppState; replies: Reply[]; proposal: Slot | null; legacy: boolean }
