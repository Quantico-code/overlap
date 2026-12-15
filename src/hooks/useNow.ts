import { useEffect, useState } from 'react'

export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: number | undefined
    function resume() {
      window.clearInterval(timer)
      if (!document.hidden) {
        setNow(new Date())
        timer = window.setInterval(() => setNow(new Date()), intervalMs)
      }
    }
    resume()
    document.addEventListener('visibilitychange', resume)
    return () => {
      document.removeEventListener('visibilitychange', resume)
      window.clearInterval(timer)
    }
  }, [intervalMs])
  return now
}
