import { challenges, TRAINING_LABELS, type WorldState } from '../../../domain'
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
  const { starts, appearances, minutes } = p.seasonStats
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
      return { title, goal: '把稳定出场变成球队荣誉', scene: `本季 ${starts} 次首发。下一场，你能帮${club.nameZh}再往前走一步吗？`, to: '/schedule', action: '查看争冠形势' }
    case '赢得信任':
      return { title, goal: '向单季 15 次首发迈进', scene: `已有 ${starts} 次首发，还差 ${15 - starts} 次。想让${coach}继续把你写进首发名单，别忽略赛前体能。`, ...review }
    case '证明自己':
      return { title, goal: '争取本赛季第一次首发', scene: `本季出场 ${appearances} 次、${minutes} 分钟。下一张首发名单上，会有你的名字吗？`, ...review }
    default:
      return { title, goal: '争取第一次登场', scene: `走进${club.nameZh}的训练场，第一道考验是让${coach}记住你。`, ...review }
  }
}

function setback(world: WorldState) {
  const match = world.lastMatch
  if (!match || match.status !== 'final' || match.season !== world.season) return ''
  if (![match.homeId, match.awayId].includes(world.clubId)) return ''
  if (!match.userPlayed) return '上场比赛你未出场。看看同位置竞争，再决定本周练什么。'
  const goals = (match.homeGoals - match.awayGoals) * (world.clubId === match.homeId ? 1 : -1)
  if (goals < 0) return '上场失利。回看你在场上的选择，挑一个环节重新练。'
  if (!match.userStarted) return `上场替补出战 ${match.userMinutes} 分钟。短暂的机会，也是下一次首发的起点。`
  return ''
}

export function careerChapter(world: WorldState): Chapter {
  const chapter = nextChapter(world)
  if (world.retired) return chapter
  const challenge = world.office?.challenges?.current
  if (challenge?.status === 'active') {
    const [title, goal] = challenges[challenge.id]
    return { title, goal, scene: challenge.progress, to: '/profile', action: '查看挑战档案' }
  }
  const injury = world.players[world.playerId].injury
  if (injury) return { title: chapter.title, goal: '先把身体养好', scene: `${injury.kind}，预计还要休养 ${injury.daysLeft} 天。复出前，恢复比加练重要。`,
    to: '/game?plan=1', action: '调整恢复计划' }
  const turn = setback(world)
  return turn ? { ...chapter, scene: turn + chapter.scene } : chapter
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
