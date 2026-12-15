import type { Person } from '../types'

const key = 'overlap:teams'
export type Team = { id: string; name: string; people: Person[] }
export function listTeams(): Team[] {
  try {
    const teams: Team[] = JSON.parse(localStorage.getItem(key) ?? '[]')
    return teams.slice(0, 10).filter(t => typeof t.name === 'string' && Array.isArray(t.people))
  } catch { return [] }
}
export function saveTeam(name: string, people: Person[]): Team {
  const teams = listTeams()
  const team = { id: teams.find(t => t.name === name)?.id ?? crypto.randomUUID(), name, people: structuredClone(people) }
  try { localStorage.setItem(key, JSON.stringify([team, ...teams.filter(t => t.name !== name)].slice(0, 10))) }
  catch { /* The caller checks the saved list when storage is unavailable. */ }
  return team
}
export function deleteTeam(id: string): void {
  try { localStorage.setItem(key, JSON.stringify(listTeams().filter(t => t.id !== id))) } catch { return }
}
