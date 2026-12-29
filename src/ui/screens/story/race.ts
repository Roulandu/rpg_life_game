import { computeLeagueTable, promotionPlaces, type LeagueTableRow, type WorldState } from '../../../domain'
import { nextFixtureOf, opponentOfClub } from '../../gameHelpers'
import type { Chapter } from './chapter'

type Chase = Pick<Chapter, 'goal' | 'scene'> & { title?: string }

function championship(world: WorldState, table: LeagueTableRow[], place: number, remaining: number): Chase {
  const mine = table[place]
  const rival = table[place === 0 ? 1 : 0]
  const gap = mine.points - rival.points
  const name = world.clubs[rival.clubId].nameZh
  const next = nextFixtureOf(world, world.clubId)
  const direct = next && next.competitionId === world.clubs[world.clubId].leagueId &&
    opponentOfClub(world, next, world.clubId)?.id === rival.clubId
  const margin = gap === 0 ? '同分' : (gap > 0 ? '领先 ' : '落后 ') + Math.abs(gap) + ' 分'
  const tally = `联赛还剩 ${remaining} 轮。你们积 ${mine.points} 分，${name}积 ${rival.points} 分。`
  const goal = direct ? `与${name}正面交锋` : `${place ? '追赶榜首' : '守住榜首'} · ${margin}`
  return { title: '争冠时刻', goal, scene: tally + (direct ? '这一场，双方都能改变分差。' : '') }
}

function cutoff(world: WorldState, table: LeagueTableRow[], place: number, remaining: number): Chase {
  const league = world.leagues[world.clubs[world.clubId].leagueId]
  const direct = promotionPlaces(world, league).direct
  const danger = table.length - league.relegationSlots
  const up = direct > 0 && place < direct + 3
  const down = league.relegationSlots > 0 && place >= danger - 3
  const border = up ? direct : down ? danger : place
  const other = table[place < border ? border : Math.max(0, border - 1)]
  const gap = table[place].points - other.points
  const label = up ? '直接升级区' : down ? '安全区' : '前一名'
  const goal = up ? '争取直接升级' : down ? '保住联赛席位' : '再向前一名'
  const margin = gap === 0 ? '同分' : (gap > 0 ? '领先 ' : '落后 ') + Math.abs(gap) + ' 分'
  return { title: '赛季冲刺', goal, scene: `还剩 ${remaining} 轮，暂列第 ${place + 1}。对照${label}的${world.clubs[other.clubId].nameZh}，你们${margin}。` }
}

function finish(table: LeagueTableRow[], place: number, rounds: number, left: number): Chase | undefined {
  const mine = table[place]
  const clear = place === 0 && table.slice(1).every(t => mine.points > t.points + 3 * (rounds - t.played))
  if (left === 0 && table.every(t => t.played === rounds)) {
    const goal = place ? `赛季定格在第 ${place + 1} 名` : '联赛冠军，属于你们'
    return { title: '联赛收官', goal, scene: `${mine.won} 胜 ${mine.drawn} 平 ${mine.lost} 负，积 ${mine.points} 分。回看这段旅程。` }
  }
  if (clear) return { title: '夺冠时刻', goal: '提前锁定冠军', scene: `积 ${mine.points} 分，领先第二名 ${mine.points - table[1].points} 分。还剩 ${left} 轮，已经没有球队能追上你们。` }
}

function tableAction(end: Chase | undefined, chase: boolean) {
  if (end) return '查看积分榜'
  return chase ? '查看争冠形势' : '查看积分差'
}

export function seasonRace(world: WorldState, table?: LeagueTableRow[]): Chapter | undefined {
  const league = world.leagues[world.clubs[world.clubId].leagueId]
  const rows = table || computeLeagueTable(world, league.id)
  const place = rows.findIndex(r => r.clubId === world.clubId)
  if (place < 0 || rows.length < 2) return
  const mine = rows[place]
  const rounds = (rows.length - 1) * 2
  const left = rounds - mine.played
  if (mine.played < Math.min(8, rounds / 2)) return
  const end = finish(rows, place, rounds, left)
  const chase = place <= 2 && rows[0].points - mine.points <= Math.min(6, left * 3)
  if (!end && !chase && left > 8) return
  const describe = chase ? championship : cutoff
  const target = end ?? describe(world, rows, place, left)
  return { title: '联赛', ...target, to: '/schedule?tab=table', action: tableAction(end, chase) }
}
