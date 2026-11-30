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

// Prerendered HTML is a crawlable snapshot, not a hydration target.
// createRoot replaces #root. The pending flag hides that snapshot until the
// replacement commits, so visitors do not see the static tree and then the
// animated tree. Without JavaScript the flag is never set and the snapshot stays.
if (document.documentElement.getAttribute('data-prerender') === 'pending') {
  flushSync(renderApp)
  document.documentElement.removeAttribute('data-prerender')
} else {
  renderApp()
}
