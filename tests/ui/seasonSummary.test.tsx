import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import type { SeasonTransition } from '../../src/engine/season'
import { useGameStore } from '../../src/store'
import { SeasonSummaryModal } from '../../src/ui/components/SeasonSummaryModal'
import { renderWithRouter } from './renderScreen'
import { starSeason } from '../fixtures/saveV50'
import { endSeason } from '../../src/engine'
import { nextFixtureOf, opponentOfClub } from '../../src/ui/gameHelpers'
import type { NickFact } from '../../src/domain'

afterEach(() => cleanup())

/** 结算横幅只读 store，这里给一份「保级成功、踢了 30 场」的中游赛季。 */
function transition(overrides: Partial<SeasonTransition> = {}): SeasonTransition {
  return {
    season: 2026,
    newSeason: 2027,
    summary: {
      season: 2026,
      clubId: 'club:north',
      clubName: '北看台联',
      tier: 3,
      leaguePosition: 7,
      appearances: 30,
      goals: 12,
      assists: 5,
      averageRating: 7.1,
      awards: [],
    },
    champion: false,
    promoted: false,
    relegated: false,
    retired: false,
    retirementReason: null,
    awards: [],
    ...overrides,
  }
}

beforeEach(() => useGameStore.setState({ seasonTransition: null, world: null }))

describe('赛季封面与开局', () => {
  it('联赛冠军与升级同屏，不把金球结果或重复升级备注提前写入封面', () => {
    const summary = { ...transition().summary, leaguePosition: 1, note: '随队升级' }
    const seasonTransition = transition({ summary, champion: true, promoted: true, awards: ['北区联赛冠军', '金球奖'] })
    useGameStore.setState({ seasonTransition })
    renderWithRouter(<SeasonSummaryModal />)
    const cover = screen.getByLabelText('赛季封面')
    expect(cover).toHaveTextContent('夺冠升级')
    expect(cover).toHaveTextContent('北看台联 · 联赛第 1 名')
    expect(cover.querySelector('img')).toHaveAttribute('src', '/trophy.webp')
    expect(screen.queryByText(/金球奖|随队升级/)).toBeNull()
  })

  it('普通赛季遇到杯赛冠军也不冒称联赛夺冠，仍能回顾个人贡献', () => {
    useGameStore.setState({ seasonTransition: transition({ awards: ['国内杯冠军'] }) })
    renderWithRouter(<SeasonSummaryModal />)
    const cover = screen.getByLabelText('赛季封面')
    expect(cover).toHaveTextContent('参与 17 球')
    expect(cover.querySelector('img')).toHaveAttribute('src', '/touchline.webp')
    expect(screen.getByText('国内杯冠军')).toBeVisible()
    expect(screen.queryByLabelText('新季首战')).toBeNull()
  })

  it('降级与未上场不虚构排名、评分和精彩表现', () => {
    const summary = { ...transition().summary, leaguePosition: 0, appearances: 0, goals: 0, assists: 0, averageRating: 0 }
    useGameStore.setState({ seasonTransition: transition({ summary, relegated: true }) })
    renderWithRouter(<SeasonSummaryModal />)
    expect(screen.getByLabelText('赛季封面')).toHaveTextContent('球队降级')
    expect(screen.queryByText(/联赛第|参与 .* 球/)).toBeNull()
    expect(screen.queryByLabelText('赛季瞬间')).toBeNull()
  })

  it('只引用本季看台记录，去重新旧快照，新东家按实际新赛程展示对手', () => {
    const world = starSeason()
    const ended = endSeason(world)
    const f: NickFact = { teamId: 'old', otherId: 'r', team: '旧城联', opponent: '白港', season: ended.season, week: 2,
      fixture: 'match2', line: 'MID', scored: 1, conceded: 1, minutes: 22, started: false, goals: [84], assists: [], rating: 6.5 }
    const old = { ...f, season: f.season - 1, opponent: '旧赛季对手', goals: [18, 24, 86], scored: 3 }
    world.office!.nicknames = [
      { key: 'sub', count: 1, first: f, latest: f },
      { key: 'hat', count: 1, first: old, latest: old },
    ]
    const seasonTransition = { ...ended, summary: { ...ended.summary, clubId: 'old', clubName: '旧城联' } }
    const fixture = nextFixtureOf(world, world.clubId)!
    const before = JSON.stringify(world)
    useGameStore.setState({ world, seasonTransition })
    renderWithRouter(<SeasonSummaryModal />)
    const scene = screen.getByLabelText('赛季瞬间')
    expect(scene).toHaveTextContent('84′')
    expect(scene).toHaveTextContent('旧城联 1–1 白港')
    expect(scene).not.toHaveTextContent('旧赛季对手')
    expect(screen.getAllByText(/白港/)).toHaveLength(1)
    const next = screen.getByLabelText('新季首战')
    expect(next).toHaveTextContent(world.clubs[world.clubId].nameZh)
    expect(next).toHaveTextContent(opponentOfClub(world, fixture, world.clubId)!.nameZh)
    expect(JSON.stringify(world)).toEqual(before)
  })

})

describe('赛季回忆与赛程边界', () => {
  it('没有看台记录时对照相邻两季的首发，首场中立地杯赛不写成主场联赛', () => {
    const world = starSeason()
    const seasonTransition = endSeason(world)
    const stats = world.players[world.playerId].careerStats.at(-1)!
    stats.starts = 21
    world.players[world.playerId].careerStats.unshift({ ...stats, season: stats.season - 1, starts: 9 })
    const fixture = nextFixtureOf(world, world.clubId)!
    fixture.neutral = true
    fixture.competitionId = 'cup:test'
    useGameStore.setState({ world, seasonTransition })
    renderWithRouter(<SeasonSummaryModal />)
    expect(screen.getByLabelText('联赛出场回顾')).toHaveTextContent('比上季多 12 次首发')
    const next = screen.getByLabelText('新季首战')
    expect(next).toHaveTextContent('中立场对阵')
    expect(next).not.toHaveTextContent(world.leagues[world.clubs[world.clubId].leagueId].nameZh)
  })

  it('轮换回忆按周次排序，回到开头时仍保留原结算状态', () => {
    const world = starSeason()
    const seasonTransition = endSeason(world)
    const first: NickFact = { teamId: 'a', otherId: 'b', team: '旧城联', opponent: '白港', season: seasonTransition.season,
      week: 2, fixture: 'match2', line: 'MID', scored: 1, conceded: 1, minutes: 22, started: false, goals: [84], assists: [], rating: 6.5 }
    const latest = { ...first, fixture: 'match4', opponent: '蓝港', goals: [89], week: 4 }
    world.office!.nicknames = [{ key: 'sub', count: 2, first, latest }]
    useGameStore.setState({ world, seasonTransition })
    renderWithRouter(<SeasonSummaryModal />)
    const button = screen.getByRole('button', { name: '下一段赛季回忆' })
    expect(screen.getByLabelText('赛季瞬间')).toHaveTextContent('白港')
    fireEvent.click(button)
    expect(screen.getByLabelText('赛季瞬间')).toHaveTextContent('89′ 进球')
    fireEvent.click(button)
    expect(screen.getByLabelText('赛季瞬间')).toHaveTextContent('白港')
    expect(useGameStore.getState().seasonTransition).toBe(seasonTransition)
  })
})

describe('赛季结算横幅', () => {
  it('报名字后就绪：横幅按 store 里的结算数据出现', () => {
    useGameStore.setState({ seasonTransition: transition() })

    renderWithRouter(<SeasonSummaryModal />)

    expect(screen.getByRole('dialog', { name: '2026/27 赛季结束' })).toBeInTheDocument()
    expect(screen.getByText('北看台联 · 联赛第 7 名')).toBeInTheDocument()
  })

  it('点「开始新赛季」把结算数据清空，横幅不再回来', () => {
    useGameStore.setState({ seasonTransition: transition() })
    renderWithRouter(<SeasonSummaryModal />)

    fireEvent.click(screen.getByRole('button', { name: '开始 2027/28 赛季' }))

    expect(useGameStore.getState().seasonTransition).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('退役那年的横幅只留「查看生涯时间线」，点它同样清掉结算数据', () => {
    useGameStore.setState({ seasonTransition: transition({ retired: true }) })
    renderWithRouter(<SeasonSummaryModal />)

    expect(screen.queryByRole('button', { name: /开始 \d/ })).toBeNull()
    expect(screen.getByLabelText('赛季封面')).toHaveTextContent('告别赛季')
    expect(screen.queryByLabelText('新季首战')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '查看生涯时间线' }))

    expect(useGameStore.getState().seasonTransition).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
