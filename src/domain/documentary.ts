import { displayName } from './names'
import { leagueYears, museumItems, seasons, type Exhibit } from './museum'
import { nicknameTitles } from './nicknames'
import type { WorldState } from './types'

export type Chapter = { label: string; title: string; body: string }

function people(w: WorldState): Chapter[] {
  const rows: Chapter[] = []
  const rival = w.office?.rival
  if (rival && rival.wins + rival.draws + rival.losses + rival.together + rival.national > 0) {
    rows.push({ label: '一生之敌', title: '球场的另一边',
      body: '遇见' + rival.name + '，你们交手 ' + rival.wins + ' 胜 ' + rival.draws + ' 平 ' + rival.losses +
        ' 负，俱乐部并肩 ' + rival.together + ' 次，国家队合作 ' + rival.national + ' 次。' })
  }
  const partner = w.office?.duo?.pairs.filter(p => p.games > 0).sort((a, b) => b.games - a.games)[0]
  if (partner) rows.push({ label: '并肩作战', title: partner.name,
    body: '你们同场 ' + partner.games + ' 次，直接连线破门 ' + partner.links + ' 次，重逢 ' + partner.reunions + ' 次。' })
  const change = w.office?.coaching?.changes[0]
  if (change) rows.push({ label: '教练席', title: change.season + ' · 第 ' + change.week + ' 周',
    body: change.before + '因' + change.reason + '离任。' + change.after + '接过了教鞭。' })
  return rows
}

function highlights(w: WorldState): Chapter[] {
  const shots: Chapter[] = []
  for (const r of w.office?.nicknames ?? []) {
    const f = r.first
    shots.push({ label: '看台记忆 · ' + f.season + ' 第 ' + f.week + ' 周', title: nicknameTitles[r.key],
      body: f.team + ' ' + f.scored + '–' + f.conceded + ' ' + f.opponent + '。你交出 ' + f.goals.length +
        ' 球 ' + f.assists.length + ' 助攻，评分 ' + f.rating.toFixed(1) + '。这个外号从那天叫响。' })
  }
  return shots.reverse()
}

function turningPoints(w: WorldState, items: Exhibit[]): Chapter[] {
  const rows: Chapter[] = []
  const milestones = items.filter(r => r.kind === 'milestone')
  const marks = milestones.filter(r => !r.id.startsWith('national:'))
  for (const season of new Set(marks.map(r => r.season).reverse())) {
    const titles = marks.filter(r => r.season === season).map(r => r.title)
    rows.push({ label: season + ' · 里程碑', title: '再进一步', body: titles.join('、') + '。' })
  }
  for (const item of milestones.filter(r => r.id.startsWith('national:')).reverse()) {
    rows.push({ label: item.season + ' · 国家队', title: item.title, body: item.detail })
  }
  const deals = w.office?.transfers ?? []
  const moves = deals.filter(t => ['签约', '免签报到', '租借', '归队'].includes(t.kind))
  for (const t of moves.slice(0, 6).reverse()) {
    rows.push({ label: t.season + ' · 第 ' + t.week + ' 周', title: t.kind,
      body: '从' + t.from + '来到' + t.to + '，你开始了新的旅程。' })
  }
  return rows
}

export function careerFilm(w: WorldState): Chapter[] {
  const years = leagueYears(w)
  const items = museumItems(w)
  const completed = seasons(w)
  const chapters: Chapter[] = [{ label: '绿茵人生 · 生涯纪录片', title: displayName(w.players[w.playerId]),
    body: (completed.length ? '走过 ' + completed.length + ' 个完整赛季。' : '第一个赛季，故事刚刚开始。') + '奖杯 ' +
      items.filter(i => i.kind === 'cup').length + ' 座，奖牌及个人奖 ' + items.filter(i => i.kind === 'medal').length + ' 项。' }]
  for (const s of completed) {
    const prizes = items.filter(i => i.season === s.season && i.kind !== 'milestone').map(i => i.title)
    chapters.push({ label: s.season + ' · 赛季回望', title: s.clubName,
      body: '联赛第 ' + s.leaguePosition + ' 名，' + s.appearances + ' 场 ' + s.goals + ' 球 ' + s.assists +
        ' 助攻。' + (prizes.length ? prizes.join('、') + '。' : '') + (s.note ?? '') })
  }
  chapters.push(...turningPoints(w, items), ...highlights(w), ...people(w))
  const totals = (field: 'appearances' | 'goals' | 'assists') => years.reduce((n, s) => n + s[field], 0)
  chapters.push({ label: '片尾 · 联赛生涯', title: w.retired ? '挂靴之后' : '故事仍在继续',
    body: totals('appearances') + ' 次出场，' + totals('goals') + ' 个进球，' + totals('assists') + ' 次助攻。' +
      (w.retired ? '球员生涯已经落幕。' : '当前效力于' + w.clubs[w.clubId].nameZh + '。') })
  return chapters
}
