import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  try { awaitRegistration() } catch { /* Keep the planner usable without offline support. */ }
}
function awaitRegistration() {
  void navigator.serviceWorker.register('./sw.js').catch(() => undefined)
}
