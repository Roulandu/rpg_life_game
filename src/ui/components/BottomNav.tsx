import { CalendarDays, House, Menu, TrendingUp, Globe2, Mail } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useGameStore } from '../../store'
import clsx from 'clsx'

const ITEMS = [
  { to: '/game', label: '今天', icon: House },
  { to: '/schedule', label: '赛程', icon: CalendarDays },
  { to: '/profile', label: '成长', icon: TrendingUp },
  { to: '/team', label: '世界', icon: Globe2 },
  { to: '/more', label: '更多', icon: Menu },
]

export function BottomNav() {
  const { pathname } = useLocation()
  const openEvents = useGameStore((state) =>
    state.world ? Object.values(state.world.events).filter((event) => event.status === 'open').length : 0,
  )

  return (
    <>
      <nav
        aria-label="主导航"
        className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-pitch/95 backdrop-blur sm:max-w-[640px] lg:inset-y-0 lg:left-0 lg:w-[var(--sidenav-w)] lg:max-w-none lg:translate-x-0 lg:border-r lg:border-t-0"
      >
        <div className="safe-bottom grid grid-cols-5 lg:flex lg:h-full lg:flex-col lg:gap-1 lg:p-3 lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="mb-6 hidden px-3 pt-4 text-xl font-black tracking-widest lg:block">绿茵人生</div>
          {ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  clsx(
                    'relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-sm',
                    isActive
                      ? 'text-accent lg:bg-card-2'
                      : 'text-dim hover:text-muted lg:hover:bg-card-2/70 lg:hover:text-text',
                  )
                }
              >
                <span className="relative">
                  <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                  {item.to === '/game' && openEvents > 0 ? (
                    <span className="absolute -right-2 -top-1 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[9px] font-bold leading-4 text-accent-ink">
                      {openEvents > 9 ? '9+' : openEvents}
                    </span>
                  ) : null}
                </span>
                {item.label}
              </NavLink>
            )
          })}
        </div>
      </nav>
      <Link to="/inbox" aria-label="消息中心"
        className={`btn-ghost z-10 min-w-11 px-2 lg:fixed lg:bottom-8 lg:left-5 lg:right-auto lg:top-auto lg:z-50 lg:border lg:border-line lg:bg-card ${pathname === '/game' ? 'absolute right-4 top-3' : 'absolute right-4 top-1'}`}>
        <Mail size={19} /><span className="hidden lg:inline">消息中心</span>
      </Link>
    </>
  )
}
