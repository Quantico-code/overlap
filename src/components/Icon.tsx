const shapes = {
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3h.01',
  keyboard: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15h6',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M8 3v4m8-4v4M3 10h18M8 14h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1',
  left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6', down: 'm6 9 6 6 6-6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
  sparkle: 'M10 4c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9ZM19 2v6m-3-3h6',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon: 'M20.5 14a9 9 0 1 1-10.6-10.5A8.5 8.5 0 0 0 20.5 14Z',
  people: 'M15 21v-2q0-4-5-4H7q-5 0-5 4v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3.5a4 4 0 0 1 0 7.5m2 4q4 .5 4 4v2',
  plus: 'M5 12h14M12 5v14', save: 'M5 5q0-2 2-2h10q2 0 2 2v16l-7-4-7 4Z',
  close: 'M6 6l12 12M6 18 18 6', send: 'M3 11 21 3l-8 18-2-8-8-2Zm8 2L21 3',
  grip: 'M9 6v12m6-12v12', back: 'M20 12H4m7-7-7 7 7 7',
}
export function Icon({ name, size = 18 }: { name: keyof typeof shapes; size?: number }) {
  return <svg width={size} height={size} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={shapes[name]} /></svg>
}
