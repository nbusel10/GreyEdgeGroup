import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Missing #root')

const root = createRoot(rootEl)
const renderApp = () => {
  root.render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
}

// The snapshot stays on screen. createRoot replaces #root only after the
// bundle runs. If that bundle never arrives, the written page remains.
// data-snapshot lets the first paint keep revealed content visible, then
// the flag is cleared so later navigations still animate.
const fromSnapshot = document.documentElement.hasAttribute('data-snapshot')
if (fromSnapshot) {
  flushSync(renderApp)
  // The snapshot already played the entrance. Lock it so replacing #root
  // does not restart the fade and hide the hero again.
  document.querySelectorAll('.fade-slide-up').forEach((el) => {
    if (!(el instanceof HTMLElement)) return
    el.style.animation = 'none'
    el.style.opacity = '1'
    el.style.transform = 'none'
  })
  document.documentElement.removeAttribute('data-snapshot')
} else {
  renderApp()
}
