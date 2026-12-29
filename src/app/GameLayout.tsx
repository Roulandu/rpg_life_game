import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useGameStore } from '../store'
import { BottomNav } from '../ui'
import { SeasonSummaryModal } from '../ui'

export function GameLayout() {
  const world = useGameStore((state) => state.world)
  const celebrating = useGameStore(state => Boolean(state.seasonTransition))
  const location = useLocation()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const focus = params.has('museum') ? 'museum' : params.get('focus')
    const target = Array.from(document.querySelectorAll<HTMLElement>('main [data-focus]'))
      .find(node => node.dataset.focus === focus)
    if (target) {
      target.focus({ preventScroll: true })
      target.scrollIntoView?.({ block: 'start' })
    } else window.scrollTo({ top: 0 })
  }, [location.pathname, location.search, location.key])

  if (!world) return <Navigate to="/" replace />

  return (
    <div className="app-shell game-shell relative lg:pb-0">
      <main inert={celebrating} className="min-w-0 lg:mx-auto lg:w-full lg:max-w-[var(--content-max)]">
        {location.pathname !== '/game' && <div className="flex h-12 items-center border-b border-line-soft px-4 text-sm font-bold tracking-widest lg:hidden">绿茵人生</div>}
        <Outlet />
      </main>
      {!celebrating && <BottomNav />}
      <SeasonSummaryModal />
    </div>
  )
}
