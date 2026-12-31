import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { audition } from '../../src/domain'
import { generateWorld } from '../../src/world'
import { useGameStore } from '../../src/store'
import { starterOptions, TEST_NOW } from '../fixtures/career'
import { NextLesson } from '../../src/ui/screens/dashboard/NextLesson'
import { renderWithRouter } from './renderScreen'

const initial = useGameStore.getState()
afterEach(() => { cleanup(); useGameStore.setState(initial, true) })

it('生涯主页可看图完成三球加试，最后才提交三个实际选边', () => {
  const w = generateWorld(starterOptions({ position: 'CB' }), TEST_NOW)
  const player = w.players[w.playerId]
  for (const key of Object.keys(player.attributes) as (keyof typeof player.attributes)[]) player.attributes[key] = 10
  w.office!.pitch = { mode: 'manual', club: w.clubId,
    trial: { path: ['seq:1:block'], line: '解围', success: true, scored: false },
    memories: [{ club: w.clubId, season: w.season, minute: 0, line: '', response: '', reaction: 'bench', match: 'test' }] }
  const act = vi.fn()
  useGameStore.setState({ world: w, actOnCareer: act })
  renderWithRouter(<NextLesson world={w} />)
  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
  click(/参加加试/)
  const reads = audition(w)!.map(t => t.open)
  reads.forEach((lane, i) => {
    expect(screen.getByRole('img', { name: '三路跑位图' })).toBeVisible()
    click(['左路','中路','右路'][lane])
    expect(act).not.toHaveBeenCalled()
    click(i === 2 ? /通过加试/ : /下一球/)
  })
  expect(act).toHaveBeenCalledWith({ type: 'earnMinutes', match: 'test', reads })
})
