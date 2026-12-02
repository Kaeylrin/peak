import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const root = document.getElementById('root')
const splash = document.getElementById('peak-startup')

function revealDashboard() {
  let revealFrame
  // Give the HTML shell a paint before revealing the committed dashboard.
  const paintFrame = requestAnimationFrame(() => {
    revealFrame = requestAnimationFrame(() => {
      splash.dataset.state = 'ready'
      splash.setAttribute('aria-hidden', 'true')
      root.inert = false
      root.removeAttribute('aria-busy')
    })
  })
  return () => {
    cancelAnimationFrame(paintFrame)
    cancelAnimationFrame(revealFrame)
  }
}

function reportError(error) {
  console.error(error)
  window.dispatchEvent(new Event('peak:startup-error'))
}

// The dashboard and its stylesheet load separately from the HTML shell.
import('./App.jsx').then(({ default: App }) => {
  createRoot(root, { onUncaughtError: reportError }).render(
    <StrictMode>
      <App onReady={revealDashboard} />
    </StrictMode>,
  )
}).catch(reportError)
