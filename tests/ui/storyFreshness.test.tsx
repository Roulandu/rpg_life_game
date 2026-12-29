import { afterEach, expect, it } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import { contactKey, type WorldState } from '../../src/domain'
import { careerAction } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { DashboardScreen, TimelineScreen } from '../../src/ui'
import { nextFixtureOf, opponentOfClub } from '../../src/ui/gameHelpers'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

function story(world: WorldState, expanded = false) {
  cleanup()
  useGameStore.setState({ world, hydrated: true, saves: [] })
  renderWithRouter(expanded ? <TimelineScreen /> : <DashboardScreen />)
  return screen.getByRole('region', { name: '我的生涯主线' })
}

it('回归: 第 15 周到期时改用本周提醒，兑现后只展示已发生的结果', () => {
  const w = generateWorld(testOptions({ seed: 462852 }), TEST_NOW)
  const person = Object.values(w.relationships).find(r => r.role === 'coach')!
  w.week = 14
  careerAction(w, { type: 'visit', id: person.id })
  expect(story(w)).toHaveTextContent('下周')
  w.week++
  const due = story(w)
  expect(due).toHaveTextContent('本周')
  expect(due).toHaveTextContent('复盘近期训练')
  expect(due).not.toHaveTextContent('下周')
  expect(screen.getByRole('link', { name: /去赴约/ })).toBeVisible()
  careerAction(w, { type: 'visit', id: person.id })
  const done = story(w)
  expect(done).toHaveTextContent('兑现约定')
  expect(done).not.toHaveTextContent(/记得赴约|下周见/)
  expect(screen.queryByRole('link', { name: /去赴约/ })).toBeNull()
})

it('回归: 旧档约定跨季后仍按绝对周提醒，不复述旧时间', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  const person = Object.values(w.relationships).find(r => r.role === 'family')!
  w.week = w.totalWeeks
  w.office!.connections = { [contactKey(person, w.clubId)]: {
    name: person.nameZh, entries: ['约定下周留一晚和家人吃饭，信任 +0'], due: w.season * w.totalWeeks + w.week + 1,
  } }
  expect(story(w)).toHaveTextContent('下周')
  w.week = 1
  w.season++
  const due = story(w)
  expect(due).toHaveTextContent(/本周.*和家人吃饭/)
  expect(due).not.toHaveTextContent(/下周|信任 \+0/)
})

it('回归: 旧交锋离开主页，时间线保留多次交手，下一场重遇时再唤起', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  const rival = w.office!.rival!
  rival.id = w.clubs[w.clubId].squadIds[0]
  rival.meetings = [w.season + ' 第2周 · 直接交锋 · 客场扳平', w.season + ' 第1周 · 直接交锋 · 主场失利']
  w.week = 2
  expect(story(w)).toHaveTextContent('客场扳平')
  w.week = 12
  expect(story(w)).not.toHaveTextContent('客场扳平')
  const archive = story(w, true)
  expect(archive).toHaveTextContent('客场扳平')
  expect(archive).toHaveTextContent('主场失利')
  rival.id = opponentOfClub(w, nextFixtureOf(w, w.clubId)!, w.clubId)!.squadIds[0]
  expect(story(w)).toHaveTextContent(/又要碰上.*客场扳平/)
})

it('回归: 兑现后的旧回应不在主页长期置顶，历史仍可查阅', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  const person = Object.values(w.relationships).find(r => r.role === 'agent')!
  careerAction(w, { type: 'visit', id: person.id })
  w.week++
  careerAction(w, { type: 'visit', id: person.id })
  w.week += 10
  expect(story(w)).not.toHaveTextContent('兑现约定')
  expect(story(w, true)).toHaveTextContent('兑现约定')
})
