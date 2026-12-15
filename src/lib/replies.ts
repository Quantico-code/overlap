import type { Reply } from '../types'

export function commonWindow(replies: Reply[]) {
  if (!replies.length) return null
  const start = Math.max(...replies.map(r => r.start))
  const end = Math.min(...replies.map(r => r.start + r.duration))
  return end - start >= 15 ? { start, duration: end - start } : null
}
