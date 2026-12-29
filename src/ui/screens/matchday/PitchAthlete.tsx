import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { displayName, type PitchPlayer } from '../../../domain'

// Keep final left/top anchors for static renderers. Animate the inverse displacement
// within the camera plane (85.6% × 83.2% of a 1.58:1 frame) without reading layout.
function displace(node: HTMLElement, dx: number, dy: number, duration: number) {
  if (!duration || !node.animate || (dx === 0 && dy === 0)) return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const from = `translate3d(${-dx * 85.6}cqw,${-dy * 83.2 / 1.58}cqw,0)`
  const animation = node.animate([{ transform: from }, { transform: 'translate3d(0,0,0)' }], {
    duration, easing: 'ease-out',
  })
  return () => animation.cancel()
}

// Pre-drawn 10-phase cycle. Update gait at match ticks, never schedule a JS render per limb.
function Runner({ player, duration }: { player: PitchPlayer; duration: number }) {
  const node = useRef<HTMLSpanElement>(null)
  const { x, y, number, position, side } = player
  const last = useRef({ x, y })
  const kit = position === 'GK' ? 6 : side === 'home' ? 0 : 3
  useLayoutEffect(() => {
    const actor = node.current!
    const dx = x - last.current.x
    const dy = y - last.current.y
    last.current = { x, y }
    const running = duration > 0 && Math.hypot(dx * 105, dy * 68) > 0.85
    actor.toggleAttribute('data-running', running)
    actor.style.scale = (running && Math.abs(dx * 105) > 1 ? dx < 0 : side === 'away') ? '-1 1' : '1 1'
    return displace(actor.parentElement!, dx, dy, duration)
  }, [x, y, side, duration])
  return (
    <span ref={node} data-athlete="" aria-hidden="true" className="broadcast-athlete"
      style={{ backgroundPositionY: `${(kit + number % 3) * 12.5}%` }} />
  )
}

export function PitchAthlete({ player, duration }: { player: PitchPlayer; duration: number }) {
  const { x, y, number, isUser, hasBall } = player
  const style = {
    left: `${x * 100}%`, top: `${y * 100}%`, zIndex: Math.round(y * 90) + 1,
    '--offset': `${-number * 61}ms`,
  } as CSSProperties
  return (
    <span data-testid="pitch-player" data-player-id={player.id} data-side={player.side}
      data-user={isUser || undefined} data-carrier={hasBall || undefined} data-keeper={player.position === 'GK' || undefined}
      className="broadcast-player" style={style}>
      <span data-testid="pitch-player-dot" className="boot-shadow absolute -translate-x-1/2 -translate-y-1/2" />
      <Runner player={player} duration={duration} />
      {isUser && <span data-marker="" className="broadcast-marker" />}
      <span className="broadcast-tag">
        <span data-shirt="" className="whitespace-nowrap">{number}</span>
        <span className="hidden sm:block">{displayName(player)}</span>
      </span>
    </span>
  )
}
