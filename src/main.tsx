import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => {
        const cacheLoadedAssets = () => {
          const controller = navigator.serviceWorker.controller
          if (!controller) return false

          const urls = performance
            .getEntriesByType('resource')
            .map((entry) => entry.name)
          controller.postMessage({ type: 'CACHE_LOADED_ASSETS', urls })
          return true
        }

        if (!cacheLoadedAssets()) {
          navigator.serviceWorker.addEventListener('controllerchange', cacheLoadedAssets, { once: true })
        }
      })
      .catch((error: unknown) => {
        console.error('ExpiryMY service worker registration failed:', error)
      })
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
