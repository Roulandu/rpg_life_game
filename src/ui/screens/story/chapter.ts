import { challenges, TRAINING_LABELS, type WorldState } from '../../../domain'
import type { LeagueTableRow } from '../../../domain'
import { seasonRace } from './race'
import { nextStart, onMatchday, priorSeason, recentMoment } from './recent'
import { selectionAdvice } from '../../../store'

export interface Chapter {
  title: string
  goal: string
  scene: string
  to: string
  action: string
}

function chapterTitle(world: WorldState) {
  const p = world.players[world.playerId]
  if (world.retired || p.age >= 34) return '传奇与告别'
  if (world.office?.precontract || p.contract.endSeason <= world.season) return '职业抉择'
  if (p.seasonStats.starts >= 15) return '巅峰之路'
  if (p.seasonStats.starts) return '赢得信任'
  if (p.seasonStats.appearances || p.history.some(h => h.appearances > 0)) return '证明自己'
  return '初入职业'
}

function nextChapter(world: WorldState): Chapter {
  const p = world.players[world.playerId]
  const { appearances, minutes } = p.seasonStats
  const title = chapterTitle(world)
  const club = world.clubs[world.clubId]
  const coach = club.coach.nameZh
  const review = { to: '/profile?focus=coach', action: '查看教练评估' }
  switch (title) {
    case '传奇与告别':
      return world.retired
        ? { title, goal: '把生涯留给后来的人', scene: '最后一双球鞋已经挂起。重温那些你想留下的瞬间。', to: '/profile?museum', action: '回看荣誉' }
        : { title, goal: '决定怎样踢完最后几个赛季', scene: `${p.age} 岁，本季已踢 ${minutes} 分钟。接下来，是再冲一座奖杯，还是准备告别？`, to: '/profile', action: '查看生涯档案' }
    case '职业抉择':
      return { title, goal: '决定下一站', scene: world.office?.precontract
        ? '你已经签下预合同。离队前，还有哪些约定没有兑现？'
        : `与${club.nameZh}的合同进入尾声。留下争取位置，还是去新的更衣室？`, to: '/office?focus=contracts', action: '查看合同与报价' }
    case '巅峰之路':
      return { title, ...nextStart(world), ...review }
    case '赢得信任':
      return { title, ...nextStart(world), ...review }
    case '证明自己':
      return { title, goal: '争取本赛季第一次首发', scene: `本季出场 ${appearances} 次、${minutes} 分钟。下一张首发名单上，会有你的名字吗？`, ...review }
    default:
      return { title, goal: '争取第一次登场', scene: `走进${club.nameZh}的训练场，第一道考验是让${coach}记住你。`, ...review }
  }
}

function currentTarget(world: WorldState, chapter: Chapter, table?: LeagueTableRow[]) {
  if (chapter.title === '职业抉择' || chapter.title === '传奇与告别') return chapter
  return priorSeason(world) ?? seasonRace(world, table) ?? chapter
}

export function careerChapter(world: WorldState, table?: LeagueTableRow[]): Chapter {
  const chapter = nextChapter(world)
  if (world.retired) return chapter
  if (world.lastMatch?.status === 'live') return onMatchday(world, world.lastMatch)
  const challenge = world.office?.challenges?.current
  if (challenge?.status === 'active') {
    const [title, goal] = challenges[challenge.id]
    return { title, goal, scene: challenge.progress, to: '/profile', action: '查看挑战档案' }
  }
  const injury = world.players[world.playerId].injury
  if (injury) return { title: chapter.title, goal: '先把身体养好', scene: `${injury.kind}，预计还要休养 ${injury.daysLeft} 天。复出前，恢复比加练重要。`,
    to: '/game?plan=1', action: '调整恢复计划' }
  const active = currentTarget(world, chapter, table)
  const turn = recentMoment(world)
  return turn ? { ...active, scene: turn + active.scene } : active
}

export function development(world: WorldState) {
  const p = world.players[world.playerId]
  if (world.retired) return '回顾每一段效力经历，选择值得珍藏的纪念品。'
  const assessment = selectionAdvice(world)
  const peer = world.players[assessment.rivalId ?? '']
  const rivalry = peer ? `同位置的${peer.nameZh}也在竞争。` : ''
  const advice = p.fitness < 45 ? '体能偏低，先留出恢复时间。' : experienceAdvice(p.exp)
  return `${rivalry}教练信任 ${Math.round(assessment.trust)}，当前评估为${assessment.role}。本周选择了${TRAINING_LABELS[world.weekPlan.training]}。${advice}`
}

function experienceAdvice(exp: number) {
  return exp ? `有 ${exp} 点经验可以用于属性或绝技。` : '先通过训练和比赛积累经验，再决定补强什么。'
}
