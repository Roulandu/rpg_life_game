import { manualChoice } from './duel'
import { counterChoice, openPlay } from './scouting'
import { createRng } from '../lib'
import type { KeyMoment, KeyMomentOption, MatchReport } from './matchTypes'

type Stage = 'attack' | 'defend' | 'finish' | 'loose' | 'press' | 'counter' | 'done'
type Move = [string, string, number, Stage, Stage, string, string, ('goal' | 'assist')?]

const moves: Record<Stage, Move[]> = {
  attack: [
    ['dribble', '带球突破', 0.62, 'finish', 'press', '晃过最后一名后卫', '突破被断'],
    ['combine', '撞墙传切', 0.74, 'finish', 'press', '接到队友的回做', '传切被截'],
  ],
  defend: [
    ['anticipate', '抢先断球', 0.56, 'counter', 'press', '抢到球权', '没能截住来球'],
    ['block', '封堵线路', 0.72, 'counter', 'press', '挡下来球', '被对方穿过防线'],
  ],
  finish: [
    ['shoot', '起脚射门', 0.29, 'done', 'loose', '射门得分', '门将脱手', 'goal'],
    ['square', '横传空门', 0.39, 'done', 'press', '助攻队友破门', '横传被断', 'assist'],
  ],
  loose: [
    ['rebound', '跟进补射', 0.33, 'done', 'done', '补射入网', '补射偏出', 'goal'],
    ['layoff', '回做给队友', 0.42, 'done', 'done', '回做助攻得分', '回做被解围', 'assist'],
  ],
  press: [
    ['press', '就地反抢', 0.46, 'counter', 'done', '反抢成功，转入反击', '反抢被摆脱'],
    ['recover', '回防落位', 0.87, 'done', 'done', '回防堵住空当', '回防慢了一步'],
  ],
  counter: [
    ['launch', '直塞反击', 0.25, 'done', 'done', '直塞助攻队友得分', '直塞被拦截', 'assist'],
    ['reset', '稳住球权', 0.88, 'done', 'done', '控制住节奏', '控球失误'],
  ],
  done: [],
}

const prompts: Record<Stage, string> = {
  attack: '防线露出空当，准备怎么打进去？',
  defend: '对方压上来了，把球抢下来就能反击。',
  finish: '门将出击，远端还有队友接应。',
  loose: '皮球弹回禁区，抢在后卫前处理！',
  press: '对手准备提速，你要追上去吗？',
  counter: '球权回来了，对方还没来得及落位。',
  done: '本段结束',
}

export function sequenceSlots(report: MatchReport) {
  return (report.keyMoments ?? []).filter(openPlay).slice(0, 2)
}

export function openSequences(report?: MatchReport | null) {
  if (report?.status !== 'live') return
  for (const m of sequenceSlots(report)) {
    if (!m.outcome) m.sequence ??= []
  }
}

function difficulty(m: KeyMoment, key: string) {
  const base = m.options.reduce((sum, o) => sum + o.successChance, 0) / m.options.length
  const first = m.sequence?.[0]?.split('@')[0]
  if (first === 'seq:1:dribble' && key === 'shoot') return base / 3 - 0.08
  if (first === 'seq:1:combine' && key === 'square') return base / 3 - 0.08
  if (first === 'seq:1:anticipate' && key === 'launch') return base / 3 - 0.06
  return base / 3 - 0.17
}

function optionFor(m: KeyMoment, move: Move, step: number): KeyMomentOption {
  const [key, labelZh, chance, , , yes, no, reward] = move
  const adjusted = Math.min(0.95, Math.max(0.05, chance + difficulty(m, key)))
  const option: KeyMomentOption = {
    id: 'seq:' + step + ':' + key, labelZh, descriptionZh: yes + ' / ' + no,
    successChance: Math.round(adjusted * 100) / 100,
    ratingOnSuccess: reward ? 0.7 : 0.2, ratingOnFail: -0.2,
    moraleOnSuccess: reward ? 2 : 1, moraleOnFail: -1,
    coachOnSuccess: 1, coachOnFail: -1,
    goalOnSuccess: reward === 'goal', assistOnSuccess: reward === 'assist',
  }
  counterChoice(option, m.scout)
  return option
}

function stepRoll(m: KeyMoment, index: number) {
  if (!index) return m.roll
  return createRng(Math.round(m.roll * 10000), 'sequence', m.id, m.minute, index).next()
}

/** 每步只存动作编号。对位概率与预抽值随原回合锁定，读档可重建分支和叙述。 */
export function sequenceView(m: KeyMoment) {
  if (!m.sequence) return null
  const history: string[] = []
  let charged = false
  let spent = false
  let stage: Stage = ['save', 'duel', 'headerDuel', 'clearance'].includes(m.kind) ? 'defend' : 'attack'
  let last: { option: KeyMomentOption; roll: number; success: boolean } | undefined
  for (const [i, id] of m.sequence.entries()) {
    const move: Move | undefined = moves[stage].find(row => 'seq:' + (i + 1) + ':' + row[0] === id.split('@')[0])
    if (!move) return null
    const option = manualChoice(m, optionFor(m, move, i + 1), id, charged)
    if (!option) return null
    if (id.endsWith('!')) spent = true
    charged = !spent && (charged || option.labelZh.startsWith('精准'))
    const roll = stepRoll(m, i)
    const success = roll < option.successChance
    last = { option, roll, success }
    const touch = id.includes('@') ? option.labelZh + '，' : ''
    history.push(touch + (success ? move[5] : move[6]))
    stage = success ? move[3] : move[4]
  }
  const step = history.length + 1
  const options = moves[stage].map(move => optionFor(m, move, step))
  return { stage, step, charged, options, prompt: prompts[stage], history, last }
}
