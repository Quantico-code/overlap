import { useEffect, useRef, useState, type Ref } from 'react'

type Props = {
  text: string | (() => string)
  label: string
  icon: 'copy' | 'link' | 'check' | 'chat'
  onCopied?(): void
  ref?: Ref<HTMLButtonElement>
}
const paths = {
  copy: 'M8 8h13v13H8z M16 5V3H3v13h2',
  link: 'M10 13a5 5 0 0 0 7.1.1l3-3a5 5 0 0 0-7.1-7l-1.7 1.7 M14 11a5 5 0 0 0-7.1-.1l-3 3a5 5 0 0 0 7.1 7l1.7-1.7',
  check: 'm4 12 5 5L20 6',
  chat: 'M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.4-5A9 9 0 1 1 21 11.5Z',
}
export async function copyText(value: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(value); return true }
  catch {
    const area = document.createElement('textarea')
    area.style.cssText = 'position:fixed;opacity:0;top:0;left:0'
    area.value = value
    document.body.append(area)
    try { area.select(); return document.execCommand('copy') }
    catch { return false }
    finally { area.remove() }
  }
}
export function CopyButton({ text, label, icon, onCopied, ref }: Props) {
  const [result, setResult] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    const success = await copyText(typeof text === 'function' ? text() : text)
    if (success) onCopied?.()
    setResult(success ? 'Copied' : 'Copy failed')
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setResult(''), 1500)
  }
  const copied = result === 'Copied'
  return <button ref={ref} onClick={copy} className={`ghost copy ${copied ? 'copied' : ''}`}>
    <svg key={result} aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[copied ? 'check' : icon]} />
    </svg>
    <span className="relative" aria-live="polite">
      <span aria-hidden={!!result} className={`block ${result ? '-translate-y-px opacity-0' : ''}`}>{label}</span>
      <span className={`absolute inset-0 ${result ? '' : 'translate-y-px opacity-0'}`}>{result}</span>
    </span>
  </button>
}
