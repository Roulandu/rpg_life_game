import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PitchMap } from '../../src/ui/screens/matchday/PitchMap'
import { IDLE_PLAYBACK } from '../../src/store/livePlayback'
import { worldWithKeyMoments } from './matchdayWorld'

afterEach(cleanup)

it('回归: 转播场地可辨门网、本人、持球者与双位球衣号', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  render(<PitchMap world={world} match={match} playback={{ ...IDLE_PLAYBACK, phase: 'playing' }} />)
  const stadium = screen.getByTestId('pitch-map')
  expect(stadium.querySelectorAll('[data-net]')).toHaveLength(2)
  expect(stadium.querySelectorAll('[data-athlete]')).toHaveLength(22)
  expect(stadium.querySelectorAll('[data-carrier]')).toHaveLength(1)
  expect(stadium.querySelector('[data-user] [data-marker]')).not.toBeNull()
  const numbers = Array.from(stadium.querySelectorAll('[data-shirt]'))
  expect(numbers).toHaveLength(22)
  expect(numbers.filter(n => n.textContent!.length > 1).every(n => n.classList.contains('whitespace-nowrap'))).toBe(true)
})

it('回归: 暂停定格，进球分钟按进攻方进入对应球门', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  match.events.push({ type: 'goal', side: 'away', minute: match.currentMinute, text: '进球' })
  render(<PitchMap world={world} match={match} playback={{ ...IDLE_PLAYBACK, phase: 'paused' }} />)
  expect(screen.getByTestId('pitch-map')).toHaveAttribute('data-motion', 'still')
  expect(screen.getByTestId('pitch-ball').style.left).toBe('0%')
  expect(screen.getByTestId('pitch-ball').style.top).toBe('50%')
  expect(screen.queryByTestId('pitch-pass-line')).toBeNull()
})

it('回归: 拥挤时保留控球锚点，其他球员避让，历史只形成一条弧线', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  const history = [{ minute: match.currentMinute - 1, possession: 'away' as const, ballX: 0.22 }]
  const playback = { ...IDLE_PLAYBACK, phase: 'playing' as const, ballX: 0.91, history }
  render(<PitchMap world={world} match={match} playback={playback} />)
  const players = screen.getAllByTestId('pitch-player').map(n => [parseFloat(n.style.left), parseFloat(n.style.top)])
  for (const [i, [x, y]] of players.entries()) {
    for (const [u, v] of players.slice(i + 1)) expect(Math.hypot(x - u, (y - v) * 0.55)).toBeGreaterThanOrEqual(3.7)
  }
  expect(screen.getByTestId('pitch-ball').style.getPropertyValue('--flight')).toMatch(/cqw$/)
  expect(screen.getAllByTestId('pitch-pass-line')).toHaveLength(1)
})

it('回归: 首帧不原地跑，攻防换位有步态，暂停停止跑动', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  const playback = { ...IDLE_PLAYBACK, phase: 'playing' as const, ballX: 0.2 }
  const view = render(<PitchMap world={world} match={match} playback={playback} />)
  const stadium = screen.getByTestId('pitch-map')
  expect(stadium.querySelector('[data-running]')).toBeNull()
  view.rerender(<PitchMap world={world} match={match} playback={{ ...playback, ballX: .83 }} />)
  expect(stadium.querySelector('[data-running]')).not.toBeNull()
  view.rerender(<PitchMap world={world} match={match} playback={{ ...playback, phase: 'paused' }} />)
  expect(stadium.querySelector('[data-running]')).toBeNull()
})

it('切成战术俯视图可看全队号码，切回后持球和比赛状态不变', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  const before = JSON.stringify(match)
  render(<PitchMap world={world} match={match} playback={IDLE_PLAYBACK} />)
  const camera = screen.getByRole('button', { name: '战术视角' })
  const map = screen.getByTestId('pitch-map')
  const carrier = map.querySelector('[data-carrier]')!.getAttribute('data-player-id')
  fireEvent.click(camera)
  expect(camera).toHaveAttribute('aria-pressed', 'true')
  expect(map).toHaveAttribute('data-view', 'tactics')
  expect(map.querySelectorAll('[data-shirt]')).toHaveLength(22)
  fireEvent.click(camera)
  expect(map).toHaveAttribute('data-view', 'broadcast')
  expect(map.querySelector('[data-carrier]')).toHaveAttribute('data-player-id', carrier)
  expect(JSON.stringify(match)).toBe(before)
})

it('回归: 替补登场前不在转播标出本人', () => {
  const world = worldWithKeyMoments()
  const match = { ...world.lastMatch!, userPlayed: true, userStarted: false, userMinutes: 10, currentMinute: 0 }
  render(<PitchMap world={world} match={match} playback={IDLE_PLAYBACK} />)
  expect(screen.getByTestId('pitch-map').querySelector('[data-marker]')).toBeNull()
})

it('回归: 俯视图双方同时挤进小禁区时号码块不能相交', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  const playback = { ...IDLE_PLAYBACK, ballX: 0.97 }
  render(<PitchMap world={world} match={match} playback={playback} />)
  fireEvent.click(screen.getByRole('button', { name: '战术视角' }))
  const players = screen.getAllByTestId('pitch-player').map(n => [parseFloat(n.style.left), parseFloat(n.style.top)])
  const crowded = players.some(([x, y], i) =>
    players.slice(i + 1).some(([u, v]) => Math.abs(x - u) < 5.2 && Math.abs(y - v) < 8),
  )
  expect(crowded).toBe(false)
})

it('回归: 窄屏保留完整控球人和球队名称，允许换行', () => {
  const world = worldWithKeyMoments()
  const match = { ...world.lastMatch!, homeName: '谢菲尔德铁路竞技俱乐部' }
  render(<PitchMap world={world} match={match} playback={{ ...IDLE_PLAYBACK, possession: 'home' }} />)
  const summary = screen.getByTestId('pitch-possession')
  expect(summary).toHaveTextContent('谢菲尔德铁路竞技俱乐部控球')
  expect(summary).not.toHaveClass('truncate')
})

it('回归: 进攻压到门前，防守中场仍有纵深并留出本人和持球者的间距', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  const playback = { ...IDLE_PLAYBACK, possession: 'home' as const, ballX: .96 }
  render(<PitchMap world={world} match={match} playback={playback} />)
  const away = screen.getAllByTestId('pitch-player').filter(n => n.dataset.side === 'away')
  const forward = away.filter(n => parseFloat(n.style.left) < 75)
  expect(forward.length).toBeGreaterThanOrEqual(2)
  const carrier = screen.getByTestId('pitch-map').querySelector<HTMLElement>('[data-carrier]')!
  expect(parseFloat(carrier.style.left)).toBeCloseTo(94.8)
})

it('回归: 球员换位只插值容器坐标的 transform，不逐帧修改布局', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  const playback = { ...IDLE_PLAYBACK, phase: 'playing' as const, ballX: 0.2 }
  const view = render(<PitchMap world={world} match={match} playback={playback} />)
  const actor = screen.getByTestId('pitch-map').querySelector<HTMLElement>('[data-carrier]')!
  const animate = vi.fn(() => ({ cancel: vi.fn() }))
  Object.defineProperty(actor, 'animate', { value: animate })
  view.rerender(<PitchMap world={world} match={match} playback={{ ...playback, ballX: .8 }} />)
  expect(animate).toHaveBeenCalledWith([
    { transform: expect.stringContaining('cqw') },
    { transform: 'translate3d(0,0,0)' },
  ], expect.objectContaining({ duration: 420 }))
  expect(actor).not.toHaveClass('pitch-dot')
})
