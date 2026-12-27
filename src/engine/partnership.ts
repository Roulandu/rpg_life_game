import { activePartner, chemistry, clamp, partnerOnPitch } from '../domain'
import type { MatchReport, Partnership, TrainingFocus, WorldState } from '../domain'
import { dailyId } from './dayContext'
import { adjustRelationship } from './relationships'

export function choosePartner(w: WorldState, id: string) {
  const duo = w.office?.duo
  const player = w.players[id]
  if (!duo || duo.active === id || !player || player.isUser || player.position === 'GK') return null
  if (player.clubId !== w.clubId || !w.clubs[w.clubId].squadIds.includes(id)) return null
  if (!duo.pairs.some(p => p.id === id)) {
    duo.pairs.push({ id, name: player.nameZh, training: 0, games: 0, links: 0, reunions: 0, apart: false })
  }
  duo.active = id
  return '和' + player.nameZh + '开始合练'
}

function announce(w: WorldState, p: Partnership, title: string, body: string) {
  const id = dailyId(w, 'duo', p.id + ':' + w.office!.sequence++)
  w.news.unshift({ id, season: w.season, week: w.week, day: w.day, kind: 'club', title, body })
  w.news = w.news.slice(0, 80)
}

export function syncPartners(w: WorldState) {
  for (const p of w.office?.duo?.pairs ?? []) {
    const apart = !w.clubs[w.clubId].squadIds.includes(p.id)
    if (p.apart && !apart) {
      p.reunions++
      announce(w, p, '与' + p.name + '重逢', '训练场上，熟悉的跑位又回来了。你们保留了 ' + chemistry(p) + ' 点默契。')
    }
    p.apart = apart
  }
}

function unlock(w: WorldState, p: Partnership, previous: number) {
  if (previous < 30 && chemistry(p) >= 30) {
    announce(w, p, '解锁黄金连线', '与' + p.name + '一起出场时，留意运动战里的专属传球机会。')
  }
}

export function trainPartner(w: WorldState, focus: TrainingFocus) {
  const p = activePartner(w)
  if (!p || p.apart || focus === 'recovery') return
  const player = w.players[p.id]
  if (!player || player.injury || player.clubId !== w.clubId) return
  const duo = w.office!.duo!
  const today = dailyId(w, 'practice')
  if (duo.lastTraining === today) return
  duo.lastTraining = today
  const previous = chemistry(p)
  p.training++
  unlock(w, p, previous)
}

export function offerCombination(w: WorldState, report: MatchReport) {
  const p = partnerOnPitch(w, report)
  if (!p || chemistry(p) < 30) return
  const m = report.keyMoments?.find(m => m.kind !== 'penalty' && m.kind !== 'freeKick')
  if (!m) return
  const base = m.options.find(o => o.assistOnSuccess)?.successChance ?? 0.24
  const bonus = Math.round(chemistry(p) / 5)
  m.options.push({
    id: 'duo:' + p.id, labelZh: '黄金连线 · ' + p.name,
    descriptionZh: '看准搭档的启动时机，送出一脚穿透防线的传球。',
    successBasisZh: '搭档默契 +' + bonus + '%', successChance: clamp(base + bonus / 100, 0.05, 0.85),
    assistOnSuccess: true, ratingOnSuccess: 0.8, ratingOnFail: -0.2,
    moraleOnSuccess: 3, moraleOnFail: -1, coachOnSuccess: 2, coachOnFail: -1,
  })
}

export function duoScorer(w: WorldState, report: MatchReport, id: string) {
  if (!id.startsWith('duo:')) return
  const p = partnerOnPitch(w, report)
  if (p && id === 'duo:' + p.id && chemistry(p) >= 30) return w.players[p.id]
}

export function recordPartnership(w: WorldState, report: MatchReport) {
  const p = partnerOnPitch(w, report)
  if (!p) return
  const duo = w.office!.duo!
  if (duo.lastMatch === report.fixtureId) return
  duo.lastMatch = report.fixtureId
  const previous = chemistry(p)
  p.games++
  const links = report.goals.filter(g => (g.scorerId === p.id && g.assistId === w.playerId) ||
    (g.assistId === p.id && g.scorerId === w.playerId)).length
  p.links += links
  adjustRelationship(w.relationships['rel:teammate:' + p.id], 0.5 + links)
  unlock(w, p, previous)
}
