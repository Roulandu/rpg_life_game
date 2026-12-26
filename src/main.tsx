import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { ErrorBoundary } from './app/ErrorBoundary'
import { applyBootTheme } from './app/theme'
import { UpdateNotice } from './app/UpdateNotice'
import { isNativePlatform, loadLargeText } from './platform'
import { router } from './router'
import './store'
import './styles.css'

type Install = () => Promise<void>

let registered = false
function WebUpdates() {
  const [install, setInstall] = useState<Install | null>(null)
  useEffect(() => {
    if (registered || !import.meta.env.PROD || import.meta.env.MODE === 'native' || isNativePlatform()) return
    registered = true
    void import('virtual:pwa-register').then(({ registerSW }) => {
      const apply = registerSW({
        immediate: true,
        onNeedRefresh: () => setInstall(() => () => apply(true)),
      })
    }).catch(() => { registered = false })
  }, [])
  return install && <UpdateNotice install={install} />
}

applyBootTheme()
if (loadLargeText()) document.documentElement.dataset.textSize = 'large'

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root element')

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
      <WebUpdates />
    </ErrorBoundary>
  </StrictMode>,
)
