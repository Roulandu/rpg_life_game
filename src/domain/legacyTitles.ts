import { z } from 'zod'
import { seasons } from './museum'
import type { WorldState } from './types'

const count = z.number().int().min(0).max(10000)
const year = z.number().int().positive()
const seasonStat = z.object({ season: year, starts: count, appearances: count })
type Year = ReturnType<typeof seasons>[number]
type Title = { name: string; reason: string }

function substituteApps(w: WorldState, rows: Year[]) {
  const total = new Map(rows.map(row => [row.season, row.appearances]))
  let subs = 0
  for (const entry of w.players[w.playerId].careerStats) {
    const stat = seasonStat.safeParse(entry)
    if (!stat.success) continue
    const { season, starts, appearances } = stat.data
    if (total.get(season) !== appearances || starts > appearances) continue
    total.delete(season)
    subs += appearances - starts
  }
  return subs
}

function clubsOf(w: WorldState, rows: Year[]) {
  const clubs = new Set(rows.map(row => row.clubId))
  for (const deal of w.office?.transfers ?? []) {
    if (!['签约', '租借', '归队', '免签报到'].includes(deal.kind)) continue
    clubs.add(deal.fromId)
    clubs.add(deal.toId)
  }
  return clubs
}

function journey(rows: Year[], clubs: Set<string>, apps: number): Title[] {
  const titles: Title[] = []
  const first = rows[0]
  if (clubs.size === 1 && rows.length >= 5 && apps >= 100) {
    titles.push({ name: '一人一城', reason: first.clubName + ' · ' + rows.length + ' 季，' + apps + ' 场，始终效力同一队。' })
  }
  if (clubs.size >= 4) {
    titles.push({ name: '浪迹天涯', reason: '赛季和成交记录中，先后效力 ' + clubs.size + ' 家俱乐部。' })
  }
  const champion = rows.find(r => r.tier === 1 && r.leaguePosition === 1 && r.appearances > 0)
  if ((first?.tier ?? 0) > 1 && champion && champion.season > first.season) {
    titles.push({ name: '草根奇迹', reason: first.season + ' 年从第 ' + first.tier + ' 级联赛起步，' +
      champion.season + ' 年随' + champion.clubName + '问鼎顶级联赛。' })
  }
  return titles
}

function comeback(w: WorldState, rows: Year[]) {
  const challenge = w.office?.challenges?.current
  if (challenge?.id === 'comeback' && challenge.status === 'won') {
    return challenge.finished + ' 年完成「天才陨落」，膝伤后单季至少首发 15 次。'
  }
  const low = rows.find(r => r.appearances <= 5)
  const high = low && rows.find(r => r.season > low.season && r.appearances >= 20)
  if (low && high) return low.season + ' 年仅出场 ' + low.appearances + ' 次，' + high.season + ' 年重返赛场，出场 ' + high.appearances + ' 次。'
}

function honors(w: WorldState, rows: Year[], apps: number) {
  const titles: Title[] = []
  const silver = rows.filter(r => r.leaguePosition === 2 && r.appearances > 0)
  const winner = rows.some(r => r.leaguePosition === 1 || r.awards.some(a => a.endsWith('冠军')))
  if (!winner && silver.length >= 2) {
    titles.push({ name: '无冕之王', reason: silver.map(s => s.season).join('、') + ' 年随队获联赛亚军，生涯未夺冠。' })
  }
  const hero = rows.find(r => r.awards.includes('世界大赛冠军'))
  if (hero) titles.push({ name: '国家英雄', reason: hero.season + ' 年代表国家队出场，获得世界大赛冠军。' })
  const revival = comeback(w, rows)
  if (revival) titles.push({ name: '浴火重生', reason: revival })
  const subs = substituteApps(w, rows)
  if (subs >= 30 && subs * 2 >= apps) titles.push({ name: '超级替补', reason: apps + ' 次出场中，' + subs + ' 次替补登场。' })
  if (apps >= 200 && rows.every(r => !r.awards.length)) {
    titles.push({ name: '平凡的伟大', reason: '没有赛季奖项，仍累积了 ' + apps + ' 次出场。' })
  }
  return titles
}

export function legacyTitles(w: WorldState) {
  if (!w.retired) return null
  const rows = seasons(w)
  const clubs = clubsOf(w, rows)
  const apps = rows.reduce((sum, r) => sum + r.appearances, 0)
  const titles = [...journey(rows, clubs, apps), ...honors(w, rows, apps)]
  return { years: rows.length, clubs: clubs.size, apps, titles }
}
