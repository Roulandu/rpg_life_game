import { keeperPossession } from './keeperOutlet'
import { groundExit } from './clearance'
import { protectsGoal, aerialEnd } from './situations'
import { liveShot, overBar, outsideFrame } from './shotRead'
import { plans } from './pitchStory'
import { styleFamily } from './mastery'
import { moveById } from './moveQueries'
import { controlWindow, manualChoice, parseTouch } from './duel'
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

const routes: Move[] = [
  ['split', '斜塞身后', 0.39, 'done', 'press', '直塞助攻破门', '传球被拦下', 'assist'],
  ['long', '迎球远射', 0.22, 'done', 'loose', '远射破门', '门将扑出', 'goal'],
  ['arc', '绝技 · 旋风弧线', 0.35, 'done', 'press', '弧线绕过门将', '弧线被看穿', 'goal'],
]

function special(m: KeyMoment, stage: Stage): Move[] {
  const style = m.duel?.field?.style
  if (!style || !style.move || (!style.evolved && style.rank < 2 && !style.signature)) return []
  const family = styleFamily(style)
  const name = style.signature ?? moveById(style.move)?.nameZh
  const label = (style.evolved ? '觉醒技 · ' : '绝技 · ') + name
  const chance = style.rank * 0.025 + (style.evolved ? 0.08 : 0)
  return techniqueRoute(stage, family, label, chance)
}

function techniqueRoute(stage: Stage, family: string, label: string, chance: number): Move[] {
  if (stage === 'defend' && family === 'shield') {
    return [['masterBlock', label, 0.69 + chance, 'counter', 'press', '预判断球', '被假动作骗过']]
  }
  if (stage !== 'attack') return []
  if (family === 'ice') return [['masterShot', label, 0.35 + chance, 'done', 'loose', '绝技破门', '被扑出', 'goal']]
  if (family === 'burst') return [['masterRun', label, 0.68 + chance, 'finish', 'press', '二次变向摆脱', '被预判']]
  if (family === 'vision') return [['master', label, 0.41 + chance, 'done', 'press', '穿透防线助攻', '传球被断', 'assist']]
  return []
}

function goalPlan(id:'link'|'solo'|'safe'):Move[] {
  const label={link:'协防包夹',solo:'抢先出击',safe:'守住位置'}[id]
  const chance={link:.72,solo:.58,safe:.86}[id]
  return [[id,'约定 · '+label,chance,'counter','press','稳稳拿住来球','没能拿住来球']]
}

function planMove(m: KeyMoment, stage: Stage): Move[] {
  if (!m.plan || !['attack', 'defend'].includes(stage)) return []
  const id = m.plan
  const label = plans[id][2]
  if (stage === 'defend') {
    if (m.kind==='save') return goalPlan(id)
    if (id === 'link') return [[id, '约定 · 协防包夹', 0.72, 'counter', 'press', '和队友合围抢下球', '对手第二次变向，从两人之间带走了球']]
    if (id === 'solo') return [[id, '约定 · 抢先出击', 0.58, 'counter', 'press', '抢先控制来球', '被对手晃过']]
    return [[id, '约定 · 守住位置', 0.86, 'counter', 'press', '守住了角度', '没能封住角度']]
  }
  if (id === 'link') return [[id, label, 0.77, 'finish', 'press', '斜插的队友送回皮球', '传球被拦截']]
  if (id === 'solo') return [[id, label, 0.68, 'finish', 'press', '虚晃后切入禁区', '被识破意图']]
  return [[id, label, 0.9, 'counter', 'press', '回传稳住球权', '回传被截']]
}

function aerialChoices(m: KeyMoment, stage: Stage): Move[] | undefined {
  const end = aerialEnd(m)
  if (!end || (stage !== 'attack' && stage !== 'defend')) return
  const plan = planMove(m, stage)
  if (end === 'attack') return [
    ['shoot','头球攻门',.36,'done','done','头球破门','头球偏出','goal'],
    ['square','后点摆渡',.41,'done','done','摆渡助攻','摆渡被破坏','assist'],
    ...plan,
  ]
  return [
    ['anticipate','抢先解围',.69,'counter','done','把球顶出禁区','没能顶远'],
    ['block','卡住落点',.76,'counter','done','卡住对方中锋','对手抢先碰球'],
    ...plan,
  ]
}

function exitChoices(m: KeyMoment): Move[] {
  const after=m.id.includes(':finish:')?'done':'counter'
  const plan = planMove(m,'defend')
  if (m.id.includes(':craft:') && m.plan) {
    const labels = {link:'队友接应',solo:'越线长传',safe:'短传脱压'}
    plan[0][1]='约定 · '+labels[m.plan]
    plan[0][3]=after
    plan[0][5]='摆脱前场逼抢'
    plan[0][6]='解围没有送到队友脚下'
  }
  return [
    ['anticipate','长传找边锋',.66,after,'done','边锋拿到第二点','落点被对手控制'],
    ['block','短传出压',.78,after,'done','接应队友拿稳了球','对手截下短传'],
    ...plan,
  ]
}

const outlets:Move[]=[
  ['throw','手抛快发',.73,'done','done','边锋接球推进','快发被截'],
  ['reset','短传组织',.89,'done','done','中卫接应，重新组织','前锋抢断'],
  ['punt','长传争顶',.57,'done','done','队友争到第一点','丢掉第二点'],
]

function specialStage(m: KeyMoment, stage: Stage) {
  if (stage==='counter' && keeperPossession(m)) return outlets
  if (groundExit(m) && stage === 'defend') return exitChoices(m)
  return aerialChoices(m,stage)
}

function duelActions(m:KeyMoment,extra:Move[]) {
  if(m.id.includes(':track:'))extra.push(['jockey','侧身卡位',.68,'counter','press','将对手挤到边路','被对手内切'])
  extra.push(['slide','滑铲截球',.56,'counter','press','铲下脚边球','被对手扣过'])
}

function available(m: KeyMoment, stage: Stage) {
  const situational=specialStage(m,stage)
  if (situational) return situational
  const field = m.duel?.field
  if (!field) return moves[stage]
  const extra = [...planMove(m, stage), ...(field.fitness >= 35 ? special(m, stage) : [])]
  if (stage==='defend' && m.kind==='duel' && m.id.includes(':craft:')) {
    duelActions(m,extra)
  }
  if (stage !== 'attack') return [...moves[stage], ...extra]
  const arc = field.technique && field.fitness >= 35 && !field.style
  return [...moves.attack, ...routes.slice(0, arc ? 3 : 2), ...extra]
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

function readSpace(m: KeyMoment, o: KeyMomentOption, key: string) {
  const f = m.duel?.field
  if (!f || !['split', 'long', 'arc'].includes(key)) return
  const window = controlWindow(m, o.id)
  const pass = key === 'split'
  const skill = pass ? m.duel!.vision : m.duel!.ice
  const cover = pass ? '紧贴盯防' : '门将封角'
  const opening = pass ? '无人跟防' : '远角有空当'
  const line = pass ? '队友前插' : '起脚'
  const shift = (skill - window.pressure) / 500 + (f.fitness - 60) / 1000
  const chance = o.successChance + shift + (window.covered ? -0.04 : 0.02)
  o.successChance = Math.round(Math.max(0.05, Math.min(0.92, chance)) * 100) / 100
  o.successBasisZh = window.run + '路' + line + ' · ' + (window.covered ? cover : opening)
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
  if (key.startsWith('master') && m.duel?.field?.style?.signature) option.signature = true
  readSpace(m, option, key)
  counterChoice(option, m.scout)
  if (m.pressureRead) counterChoice(option, -8)
  return option
}

function stepRoll(m: KeyMoment, index: number) {
  if (!index) return m.roll
  const id = m.id.replace(/:(chase|livefoot):$/,'').replace(':cinema:',':').replace(':readback:',':').replace(':track:',':').replace(':wing:',':').replace(':finish:',':').replace(':tempo:',':').replace(':rushline:',':').replace(':carry:',':').replace(':craft:',':').replace(':lanes:', ':').replace(':exit:', ':')
  const seedId = id.startsWith('km:read:') ? id.replace('km:read:', 'km:').replace(/:\d+$/, '') : id
  return createRng(Math.round(m.roll * 10000), 'sequence', seedId, m.minute, index).next()
}

// 0、1、2 是斗志，3 表示剩一次，4 表示已消耗。新开球从零开始。
function spiritAfter(state: number, o: KeyMomentOption, success: boolean, modern: boolean) {
  if (state >= 3) return 4
  const aim = parseTouch(o.id)
  if (aim?.awake) return aim.advanced ? 3 : 4
  if (o.labelZh.startsWith('精准')) return 2
  return modern && success ? Math.min(2, state + 1) : state
}

function shotStep(m: KeyMoment, o: KeyMomentOption, move: Move, success: boolean) {
  if (success && move[7]==='assist' && !o.assistOnSuccess) {
    return {line:o.labelZh+'，队友接球起脚，门将扑出',stage:'done' as const}
  }
  const [base] = o.id.split('@')
  const a = parseTouch(o.id)
  if (!a?.advanced || !liveShot(m, base)) return
  if (success) return { line: o.labelZh + '，进球！', stage: move[3] }
  const wide = outsideFrame(a) || overBar(m,base,a)
  return { line: o.labelZh, stage: wide ? 'done' as const : move[4] }
}

function resolveStep(m: KeyMoment, stage: Stage, i: number, spirit: number) {
  const id = m.sequence![i]
  const move = available(m, stage).find(row => 'seq:' + (i + 1) + ':' + row[0] === id.split('@')[0])
  if (!move) return
  const option = manualChoice(m, optionFor(m, move, i + 1), id, spirit === 2, Number(spirit === 3))
  if (!option) return
  const roll = stepRoll(m, i)
  const success = option.successChance === 1 || roll < option.successChance
  const touch = id.includes('@') || spirit === 3 ? option.labelZh + '，' : ''
  const result = shotStep(m, option, move, success) ?? {
    line: touch + (success ? move[5] : move[6]), stage: success ? move[3] : move[4],
  }
  return { option, roll, success, ...result, spirit: spiritAfter(spirit, option, success, !!m.duel?.field) }
}

export function sequenceView(m: KeyMoment) {
  if (!m.sequence) return null
  const history: string[] = []
  let spirit = m.duel?.field?.carry ?? 0
  let stage: Stage = protectsGoal(m) ? 'defend' : 'attack'
  let last: ReturnType<typeof resolveStep>
  for (let i = 0; i < m.sequence.length; i++) {
    last = resolveStep(m, stage, i, spirit)
    if (!last) return null
    history.push(last.line)
    stage = last.stage
    spirit = last.spirit
  }
  const step = history.length + 1
  const options = available(m, stage).map(move => optionFor(m, move, step))
  return { stage, step, spirit, active: Number(spirit === 3), charged: spirit === 2,
    options, prompt: prompts[stage], history, last }
}
