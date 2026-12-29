import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { MatchdayHeader } from '../../src/ui/screens/matchday/MatchdayHeader'
import { worldWithKeyMoments } from './matchdayWorld'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); vi.unstubAllGlobals(); resetUiStore() })

it('球场环境声只经手动开启，不支持音频时保留比赛', async () => {
  vi.stubGlobal('AudioContext', undefined)
  const w = worldWithKeyMoments()
  renderWithRouter(<MatchdayHeader title="比赛日" match={w.lastMatch} />)
  const toggle = screen.getByRole('button', { name: '现场声' })
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(toggle)
  expect(await screen.findByText(/现场声不可用/)).toBeInTheDocument()
  expect(screen.getByText('比赛日')).toBeVisible()
})

it('历史赛报不播放直播氛围', () => {
  const w = worldWithKeyMoments()
  renderWithRouter(<MatchdayHeader title="比赛日" match={{ ...w.lastMatch!, status: 'final' }} />)
  expect(screen.queryByRole('button', { name: '现场声' })).toBeNull()
})
