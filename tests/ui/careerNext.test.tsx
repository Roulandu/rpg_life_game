import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { contactKey, STYLE_TRAINING_BONUS, TRAINING_LABELS, type WorldState } from '../../src/domain'
import { useGameStore } from '../../src/store'
import { DashboardScreen, ScheduleScreen } from '../../src/ui'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { worldWithKeyMoments } from './matchdayWorld'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

function fresh() {
  const w = generateWorld(testOptions({ seed: 462852 }), TEST_NOW)
  w.players[w.playerId].contract.endSeason = w.season + 2
  return w
}

function mount(world: WorldState) {
  useGameStore.setState({ world, hydrated: true, saves: [] })
  renderWithRouter(<DashboardScreen />)
  return screen.getByRole('region', { name: '我的生涯主线' })
}

it('回归: 今天直接定位当周约定，不再只说下周见', () => {
  const w = fresh()
  const person = Object.values(w.relationships)[0]
  w.office!.connections = { [contactKey(person, w.clubId)]: {
    name: person.nameZh, entries: ['约定下周复盘，信任 +0'], due: w.season * w.totalWeeks + w.week,
  } }
  mount(w)
  expect(screen.getByRole('link', { name: /去赴约/ })).toHaveAttribute('href', '/office?focus=' + encodeURIComponent('visit-' + person.id))
  expect(screen.getByText(/本周日截止/)).toBeVisible()
})

it('周计划可采用与主页相同的教练建议，并保留自选', () => {
  const w = fresh()
  mount(w)
  fireEvent.click(screen.getByRole('button', { name: '安排本周训练' }))
  const panel = within(screen.getByRole('dialog'))
  const name = TRAINING_LABELS[STYLE_TRAINING_BONUS[w.clubs[w.clubId].style]]
  fireEvent.click(panel.getByRole('button', { name: /采用建议/ }))
  expect(panel.getByRole('button', { name: new RegExp('^' + name) })).toHaveAttribute('aria-pressed', 'true')
  expect(panel.getByText(/全部特训/)).toBeVisible()
  fireEvent.click(panel.getByRole('button', { name: /^恢复调整/ }))
  expect(panel.getByRole('button', { name: /^恢复调整/ })).toHaveAttribute('aria-pressed', 'true')
})

it('回归: 末轮仍在直播时不宣告结束，显示本人出场身份', () => {
  const w = worldWithKeyMoments()
  for (const f of Object.values(w.fixtures)) if (f.status === 'scheduled') f.status = 'played'
  mount(w)
  expect(screen.queryByText(/赛程已经全部结束/)).toBeNull()
  expect(screen.getByRole('region', { name: '教练建议' })).toHaveTextContent(/首发|替补|比赛中/)
})

it('回归: 升级和获奖后首周承接上季，低体能优先恢复', () => {
  const w = fresh()
  const p = w.players[w.playerId]
  p.fitness = 35
  w.seasonSummaries.push({ season: w.season - 1, clubId: w.clubId, clubName: '伯明翰联', tier: 2,
    leaguePosition: 1, appearances: 35, goals: 20, assists: 48, averageRating: 8.1, awards: ['金球奖'], note: '随队升级' })
  const story = mount(w)
  expect(story).toHaveTextContent(/升级/)
  expect(story).toHaveTextContent('48 次助攻')
  expect(story).toHaveTextContent('金球奖')
  expect(screen.getByRole('region', { name: '教练建议' })).toHaveTextContent(/恢复/)
})

it('回归: 首次首发后给短期目标，零变化不抢占头条', () => {
  const w = fresh()
  const person = Object.values(w.relationships)[0]
  w.office!.connections = { [contactKey(person, w.clubId)]: { name: person.nameZh, entries: ['在更衣室为你打气，士气 0'] } }
  Object.assign(w.players[w.playerId].seasonStats, { starts: 1, appearances: 3 })
  const story = mount(w)
  expect(story).toHaveTextContent(/第二次首发|再一次首发/)
  expect(story).not.toHaveTextContent(/15 次首发|士气 0/)
})

function dominantTeam(round: number) {
  const w = fresh()
  w.week = round
  for (const f of Object.values(w.fixtures)) {
    if (f.competitionId !== w.clubs[w.clubId].leagueId || f.week > round) continue
    Object.assign(f, { status: 'played', homeGoals: Number(f.homeId === w.clubId), awayGoals: Number(f.awayId === w.clubId) })
  }
  Object.assign(w.players[w.playerId].seasonStats, { starts: 16, appearances: 19 })
  return w
}

it('积分已锁定冠军时主线明确告知，并能直达积分榜', () => {
  const story = mount(dominantTeam(36))
  expect(story).toHaveTextContent(/提前夺冠|提前锁定冠军/)
  expect(story.querySelector('a')).toHaveAttribute('href', '/schedule?tab=table')
  cleanup()
  renderWithRouter(<ScheduleScreen />, { initialEntries: ['/schedule?tab=table'] })
  expect(screen.getByTestId('schedule-table')).not.toHaveClass('hidden')
})

it('赛程结束后主动作结算，停止预告下一场', () => {
  const w = dominantTeam(38)
  w.day = 7
  const story = mount(w)
  expect(story).not.toHaveTextContent('下一场')
  expect(screen.getByRole('button', { name: '查看赛季结算' })).toBeVisible()
})

it('第 5 周实玩回归：第一次首发进行中，不能继续问能否首发', () => {
  const w = worldWithKeyMoments()
  Object.assign(w.lastMatch!, { userPlayed: true, userStarted: true, currentMinute: 12, homeGoals: 2, awayGoals: 1 })
  Object.assign(w.players[w.playerId].seasonStats, { starts: 0, appearances: 3 })
  const story = mount(w)
  expect(story).toHaveTextContent('本季第一次首发')
  expect(story).toHaveTextContent(w.lastMatch!.homeName)
  expect(story).toHaveTextContent('2 – 1')
  expect(story).not.toHaveTextContent('争取本赛季第一次首发')
})

it('直播尚未登场时，不预报换人或提前透露替补身份', () => {
  const w = worldWithKeyMoments()
  Object.assign(w.lastMatch!, { userPlayed: true, userStarted: false, userMinutes: 20, currentMinute: 10 })
  const story = mount(w)
  expect(story).toHaveTextContent('场边')
  expect(screen.getByRole('region', { name: '教练建议' })).not.toHaveTextContent('替补')
})

it('第 1 周开球前不把零分的排序当作名次', () => {
  const w = fresh()
  w.day = 6
  mount(w)
  expect(screen.getByRole('banner')).toHaveTextContent('揭幕周')
})

it('所有球队尚未开球，主页积分卡不能把升班马按排序误报成垫底', () => {
  mount(fresh())
  expect(screen.getByText('联赛排名').closest('section')).toHaveTextContent('联赛尚未开赛')
})
