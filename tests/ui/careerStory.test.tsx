import { afterEach, expect, it } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import { nextFixtureOf, opponentOfClub } from '../../src/ui/gameHelpers'
import { startChallenge } from '../../src/engine'
import { contactKey, challengeOptions } from '../../src/domain'
import { useGameStore } from '../../src/store'
import { DashboardScreen, TimelineScreen } from '../../src/ui'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { finalizedWorld, worldWithKeyMoments } from './matchdayWorld'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

function show(world = generateWorld(testOptions(), TEST_NOW), timeline = false) {
  cleanup()
  useGameStore.setState({ world, hydrated: true, saves: [] })
  renderWithRouter(timeline ? <TimelineScreen /> : <DashboardScreen />)
  return screen.getByRole('region', { name: '我的生涯主线' })
}

it('从初入职业到争首发，职业抉择可插入主线，退役不再推荐训练', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  const p = w.players[w.playerId]
  p.contract.endSeason = w.season + 3
  expect(show(w)).toHaveTextContent('初入职业')
  p.seasonStats.appearances = 1
  expect(show(w)).toHaveTextContent('证明自己')
  p.seasonStats.starts = 1
  expect(show(w)).toHaveTextContent('赢得信任')
  p.seasonStats.starts = p.seasonStats.appearances = 15
  expect(show(w)).toHaveTextContent('巅峰之路')
  p.contract.endSeason = w.season
  expect(show(w)).toHaveTextContent('职业抉择')
  w.retired = true
  const ending = show(w)
  expect(ending).toHaveTextContent('传奇与告别')
  expect(ending).not.toHaveTextContent('安排训练')
})

it('重载后可以在时间线重读真实约定和对手交锋', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  const coach = Object.values(w.relationships).find(person => person.role === 'coach')!
  w.office!.connections = { [contactKey(coach, w.clubId)]: {
    name: coach.nameZh, entries: [], due: 3,
    facts: [{ season: w.season, week: 1, day: 1, kind: '约定', weight: 2, text: '训练后一起看录像' }],
  } }
  w.office!.rival!.meetings = ['同场交锋，客场扳平']
  const story = show(structuredClone(w), true)
  expect(story).toHaveTextContent(coach.nameZh)
  expect(story).toHaveTextContent('训练后一起看录像')
  expect(story).toHaveTextContent('同场交锋，客场扳平')
  expect(story).toHaveTextContent('赴约')
})

it('落选、失利和受伤不阻断生涯，给出具体的成长入口', () => {
  const w = finalizedWorld(worldWithKeyMoments())
  const match = w.lastMatch!
  match.userPlayed = false
  expect(show(w)).toHaveTextContent('未出场')
  match.userPlayed = true
  match.homeGoals = match.homeId === w.clubId ? 0 : 2
  match.awayGoals = 2 - match.homeGoals
  expect(show(w)).toHaveTextContent('失利')
  w.players[w.playerId].injury = { kind: '脚踝扭伤', daysLeft: 5, severity: 1 }
  expect(show(w).querySelector('a')).toHaveAttribute('href', '/match')
  w.pendingDayPlan = null
  const branch = show(w)
  expect(branch).toHaveTextContent('脚踝扭伤')
  expect(branch).toHaveTextContent('5 天')
  expect(branch.querySelector('a')).toHaveAttribute('href', '/game?plan=1')
})

it('旧档没有人物记忆仍可离线阅读，给出长期与阶段目标', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  delete w.office
  const before = JSON.stringify(w)
  const story = show(w, true)
  expect(story).toHaveTextContent('长期目标')
  expect(story).toHaveTextContent('本阶段')
  expect(JSON.stringify(w)).toBe(before)
})

it('挑战进度在普通章节之前，不冒充普通首秀', () => {
  const w = generateWorld(challengeOptions(testOptions({ challenge: 'dance' })), TEST_NOW)
  startChallenge(w, 'dance')
  expect(show(w)).toHaveTextContent('最后一舞')
})

it('若有未赴的约定，主页面优先提醒对方，故事仍保留最近的转会和采访', () => {
  const w = generateWorld(testOptions({ seed: 42 }), TEST_NOW)
  const opponent = opponentOfClub(w, nextFixtureOf(w, w.clubId)!, w.clubId)!
  w.office!.rival!.id = opponent.squadIds[0]
  const agent = Object.values(w.relationships).find(person => person.role === 'agent')!
  w.office!.connections = { [contactKey(agent, w.clubId)]: {
    name: agent.nameZh, entries: ['问过转会的事'], due: w.season * w.totalWeeks + 2,
  } }
  w.office!.transfers = [{ thread: 't', season: w.season, week: 1, day: 1, fromId: 'a', toId: 'b',
    from: '甲队', to: '乙队', kind: '拒绝', wage: 100, fee: 0, bonus: 0, commission: 0 }]
  w.office!.press = { fixture: 'm', text: '赛后', fan: '掌声', room: '队友记得你那次发言' }
  expect(show(w)).toHaveTextContent('记得赴约')
  const story = show(w, true)
  expect(story).toHaveTextContent('拒绝')
  expect(story).toHaveTextContent('队友记得你那次发言')
})
