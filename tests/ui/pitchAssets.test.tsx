import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AdvanceAction } from '../../src/ui/screens/dashboard/AdvanceAction'
import { PitchMap } from '../../src/ui/screens/matchday/PitchMap'
import { IDLE_PLAYBACK } from '../../src/store/livePlayback'
import { worldWithKeyMoments } from './matchdayWorld'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function fakeImages(decode: () => Promise<void>) {
  const sources: string[] = []
  vi.stubGlobal('Image', class {
    src = ''
    decode() {
      sources.push(this.src)
      return decode()
    }
  })
  return sources
}

it('回归: 直接进入比赛时，图片加载失败仍有完整战术号牌并允许下次重试', async () => {
  const world = worldWithKeyMoments()
  const sources = fakeImages(async () => { throw new Error('decode') })
  render(<PitchMap world={world} match={world.lastMatch!} playback={IDLE_PLAYBACK} />)
  const map = screen.getByTestId('pitch-map')
  expect(map).toHaveAttribute('data-assets', 'pending')
  await waitFor(() => expect(map).toHaveAttribute('data-assets', 'fallback'))
  expect(map).toHaveAttribute('data-view', 'tactics')
  expect(screen.getByRole('status')).toHaveTextContent('战术视角')
  expect(map.querySelectorAll('[data-shirt]')).toHaveLength(22)
  expect(sources).toHaveLength(3)
})

it('回归: 仅继续比赛日预热场地，入口与球场共用同一次解码，准备好后才显示转播', async () => {
  const world = worldWithKeyMoments()
  const props = { world: { ...world, lastMatch: null }, eventCount: 0, pendingMatch: false, resolvedMoments: 0,
    totalMoments: 3, busy: false, daysToMatch: 4, onFastForward: vi.fn(), onAdvanceDay: vi.fn(), onPlan: vi.fn() }
  let ready!: () => void
  const loading = new Promise<void>(r => { ready = r })
  const sources = fakeImages(() => loading)
  const view = render(<MemoryRouter><AdvanceAction {...props} /></MemoryRouter>)
  expect(sources).toHaveLength(0)
  view.rerender(<MemoryRouter><AdvanceAction {...props} world={world} pendingMatch /></MemoryRouter>)
  expect(new Set(sources).size).toBe(3)
  view.rerender(<PitchMap world={world} match={world.lastMatch!} playback={IDLE_PLAYBACK} />)
  const map = screen.getByTestId('pitch-map')
  expect(map).toHaveAttribute('data-assets', 'pending')
  expect(map).toHaveAttribute('data-view', 'tactics')
  ready()
  await waitFor(() => expect(map).toHaveAttribute('data-assets', 'ready'))
  expect(map).toHaveAttribute('data-view', 'broadcast')
  expect(sources).toHaveLength(3)
})
