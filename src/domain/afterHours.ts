import { z } from 'zod'
import type { WorldState } from './types'

export const offFieldLines = { family: '家庭搬迁', work: '商业拍摄', press: '采访争议', recovery: '康复记录' }
export type StoryLine = keyof typeof offFieldLines
const line = z.enum(['family', 'work', 'press', 'recovery'])
const plan = z.object({ line, due: z.number().int().positive(), follow: z.boolean() })
export const storySchema = z.object({
  queue: z.array(plan).max(4).refine(q => new Set(q.map(x => x.line)).size === q.length),
  started: z.partialRecord(line, z.number().int().positive()),
})
export function careerDay(w: WorldState) {
  return (w.season * w.totalWeeks + w.week - 1) * 7 + w.day
}

export function upcomingStories(w: WorldState) {
  return (w.office?.stories?.queue ?? []).map(item => ({
    line: item.line, label: offFieldLines[item.line] + (item.follow ? ' · 回访' : ' · 新消息'),
    remaining: Math.max(0, item.due - careerDay(w)),
  }))
}
export function activityTerms(w: WorldState, camp: boolean) {
  const player = w.players[w.playerId]
  const cost = camp ? 30000 : 15000
  const fatigue = camp ? 12 : 4
  let reason = ''
  if (w.office?.socialWeek === w.season + ':' + w.week) reason = '本周场外活动机会已用'
  else if (camp && player.injury) reason = '伤停期间无法参加训练营'
  else if (w.finance.balance < cost) reason = '可用现金不足'
  else if (player.fitness < fatigue) reason = '体能不足 ' + fatigue + ' 点'
  return { cost, fatigue, reason }
}
