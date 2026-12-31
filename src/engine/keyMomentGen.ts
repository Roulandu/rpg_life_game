import {returnAir,varyOpening} from './returnPattern'
import {varyKeeper,markTarget} from './saveTempo'
import {reserveFilm,prepareBait} from './filmChallenge'
import {tempoPool} from './tempoPool'
import {saveSceneIndex,spaceClearances} from './saveVariety'
import { defenseCredit,applyFilm,type FilmRead,moveById, optionsInPlay, positionGroup } from '../domain'
import type { KeyMoment, KeyMomentKind, KeyMomentOption, Player, WorldState } from '../domain'
import type { Rng } from '../lib'
import {
  KIND_PROMPTS,
  KIND_TITLES,
  KIND_TRIGGERS,
  optionsFor,
} from './data/keyMomentOptions'
import type { OpponentPair } from './data/scoreChance'

function deliversSetPieces(player: Player) {
  if (player.attributes.passing >= 60) return true
  return player.moves?.some(m => m.level > 0 && moveById(m.moveId)?.targets.some(t => /^(cross|freeKick):/.test(t)))
}

function kindPool(player: Player): KeyMomentKind[] {
  switch (positionGroup(player.position)) {
    case 'GK':
      return ['save', 'save', 'clearance', 'save']
    case 'DEF':
      if (player.position === 'CB' && !deliversSetPieces(player)) return ['duel', 'clearance', 'headerDuel', 'duel', 'clearance', 'duel', 'headerDuel']
      return ['duel', 'duel', 'clearance', 'headerDuel', 'clearance', 'cross', 'freeKick']
    case 'MID':
      return [
        'throughBall',
        'bigChance',
        'duel',
        'penalty',
        'cross',
        'longShot',
        'freeKick',
        'counterAttack',
      ]
    case 'FWD':
      return [
        'bigChance',
        'bigChance',
        'penalty',
        'throughBall',
        'oneOnOne',
        'counterAttack',
        'headerDuel',
        'longShot',
        'cross',
      ]
  }
}

function momentId(p: Player, kind: KeyMomentKind, index: number, minute: number) {
  const id = 'lanes:craft:rushline:tempo:finish:wing:readback:cinema:' + p.id + ':' + index
  if (kind === 'clearance') return 'km:lanes:exit:craft:rushline:tempo:finish:wing:readback:cinema:' + p.id + ':' + index
  if (kind==='duel' && positionGroup(p.position)==='MID')return 'km:defense:retry:chase:livefoot:'+id+':'+minute
  if (kind === 'save' || (kind === 'duel' && positionGroup(p.position) === 'DEF')) {
    const defense=kind==='duel'?'track:':''
    return 'km:defense:retry:' + defense + id + ':' + minute
  }
  if (['FWD','MID'].includes(positionGroup(p.position))) return 'km:read:carry:' + id + ':' + minute
  return 'km:' + id
}

function countCap(minutes: number): number {
  if (minutes >= 70) return 7
  if (minutes >= 40) return 5
  return 3
}

/** 一次关键回合生成的全部输入；`opponents` 与 `psychBonus` 必须在这里备齐，之后不再改概率。 */
export interface KeyMomentRequest {
  player: Player
  rng: Rng
  minutes: number
  isHome: boolean
  defendPlan?: boolean
  international?: boolean
  previousAttack?: number
  previousKinds?: KeyMomentKind[]
  film?: FilmRead
  study?: 'L'|'R'
  previousSaves?: KeyMoment[]
  previousSave?: KeyMoment
  startMinute?: number
  opponents?: OpponentPair | null
  signature?: import('../domain').Signature
  psychBonus?: number
}

function avoidRepeat(pool:KeyMomentKind[],count:number,previous?:KeyMomentKind[]) {
  if (!previous || previous.length!==count || !previous.every((kind,i)=>pool[i]===kind)) return
  const swap=pool.findIndex(kind=>kind!==pool[0])
  if (swap>0) [pool[0],pool[swap]]=[pool[swap],pool[0]]
}

function applyRehearsal(pool:KeyMomentKind[],request:KeyMomentRequest) {
  if (!request.defendPlan || positionGroup(request.player.position)!=='DEF') return
  const i=pool.indexOf('duel')
  if (i>=2) [pool[1],pool[i]]=[pool[i],pool[1]]
}

export function generateKeyMoments(request: KeyMomentRequest): KeyMoment[] {
  const { player, rng, minutes, isHome, startMinute = 0, opponents = null, psychBonus = 0 } = request
  if (minutes <= 0) return []
  const windowStart = Math.max(1, startMinute + 2)
  const windowEnd = Math.min(89, startMinute + minutes - 1)
  if (windowEnd <= windowStart) return []

  const rolls = rng.int(5, 7)
  const pool = tempoPool(rng.shuffle(kindPool(player)),request)
  const count = Math.min(rolls,countCap(minutes),player.position==='CB'?3:7)
  if (player.position!=='GK') avoidRepeat(pool,count,request.previousKinds)
  applyRehearsal(pool,request)
  reserveFilm(pool,count,request)
  varyKeeper(pool,request)
  spaceClearances(pool)
  varyOpening(pool,request)
  const moments: KeyMoment[] = []
  let lastMinute = windowStart - 1

  for (let index = 0; index < count; index += 1) {
    const kind = pool[index % pool.length] as KeyMomentKind
    const target =
      Math.round(windowStart + ((index + 1) * (windowEnd - windowStart)) / (count + 1)) +
      rng.int(-3, 3)
    const minute = Math.max(lastMinute + 1, Math.min(windowEnd, target))
    if (minute <= lastMinute) break
    lastMinute = minute
    const options = optionsFor(kind, { player, isHome, opponents, psychBonus, signature: request.signature })
    const safest = [...options].sort((a, b) => b.successChance - a.successChance)[0] as KeyMomentOption
    moments.push({
      id: momentId(player, kind, index, minute),
      minute,
      kind,
      titleZh: KIND_TITLES[kind],
      promptZh: KIND_PROMPTS[kind],
      triggerZh: KIND_TRIGGERS[kind],
      options,
      defaultOptionId: safest.id,
      roll: Math.round(rng.next() * 10000) / 10000,
    })
  }
  if(request.study) markCorner(moments,request.study)
  setCorners(player, moments,returnAir(moments,request,windowStart,windowEnd))
  diversifySaves(moments, request, windowStart, windowEnd)
  prepareBait(moments,request)
  if(!request.international)applyFilm(moments,request.film)
  disguiseShot(moments,request)
  markFootwork(moments,player)
  markTarget(moments,request)
  return moments
}

function disguiseShot(ms:KeyMoment[],r:KeyMomentRequest){
  if(r.international || r.player.position!=='GK')return
  const stops=r.previousSaves?.filter(m=>m.kind==='save' && defenseCredit(m)?.won)
  if(!stops || stops.length<2)return
  const shot=ms.find(m=>m.kind==='save' && !m.id.includes(':cross:'))
  if(shot)shot.id+=':disguise:'
}

function markFootwork(ms:KeyMoment[],player:Player){
  for(const m of ms){
    if(player.position==='CB' || player.position==='GK')m.id+=':livefoot:'
    if(m.id.startsWith('km:read:'))m.id+=':chase:'
  }
}

function markCorner(moments:KeyMoment[],side:string) {
  const first=moments.find(m=>m.id.startsWith('km:read:') && !['headerDuel','duel','cross'].includes(m.kind))
  if(first)first.id+=':study'+side+':turn:'
}

function setCorners(player: Player, moments: KeyMoment[],prior?:number) {
  const group = positionGroup(player.position)
  const aerials = moments.filter(m => m.kind === 'headerDuel')
  for (const [i, m] of aerials.entries()) {
    const attack = !prior && (group === 'FWD' || i % 2 === 1 || (aerials.length === 1 && m.minute >= 70))
    m.id = 'km:air:' + (attack ? 'attack:' : 'defend:') + m.id
    m.titleZh = attack ? '对方禁区 · 角球抢点' : '本方禁区 · 防空警报'
    m.promptZh = attack ? '队友踢出角球。抢前点攻门，还是摆渡给后点？' : '对手传中，身后就是球门。抢在中锋前面解围。'
    if(prior)m.promptZh='上一场 '+prior+'′ 你在对方禁区争顶。现在轮到你守门前，先卡住中锋的内线。'
    m.triggerZh = m.titleZh
    m.options = optionsInPlay(m)
    m.defaultOptionId = [...m.options].sort((a,b) => b.successChance - a.successChance)[0].id
  }
}

const saves = [
  ['close', '六码区 · 贴地快射', '射手在眼前摆腿。看支撑脚，封住射门方向。'],
  ['cross', '弧线传中 · 高空拦截', '传中越过了中卫。在球落到前锋头上之前出击。'],
  ['rush', '单刀 · 压缩角度', '对手单刀突入禁区。等他趟大，再封住去路。'],
]

function diversifySaves(moments: KeyMoment[], request:KeyMomentRequest, start:number, end:number) {
  const previous=request.previousSave
  const chances = moments.filter(m => m.kind === 'save')
  if (!chances.length) return
  const first = chances[0]
  let offset = first.minute % saves.length
  if (previous?.titleZh === saves[offset][1]) offset++
  if (first.minute === previous?.minute) {
    const index = moments.indexOf(first)
    const lo = index ? moments[index-1].minute + 1 : start
    const hi = moments[index+1] ? moments[index+1].minute - 1 : end
    first.minute = first.minute-lo >= hi-first.minute ? Math.max(lo,first.minute-4) : Math.min(hi,first.minute+4)
    first.id = first.id.replace(/:\d+$/, ':' + first.minute)
  }
  chances.forEach((m, i) => {
    const prior=i?chances[i-1].titleZh:previous?.titleZh
    const ix=saveSceneIndex(request.previousSaves??[],m.minute,saves.map(row=>row[1]),i+offset,prior)
    const [scene, title, prompt] = saves[ix]
    m.id = m.id.replace('km:defense:', 'km:defense:' + scene + ':')
    m.titleZh = title
    m.promptZh = prompt
    m.triggerZh = title
  })
}

export function pendingKeyMoments(world: WorldState): KeyMoment[] {
  return (world.lastMatch?.keyMoments ?? []).filter((moment) => !moment.outcome)
}

export function hasPendingKeyMoments(world: WorldState): boolean {
  return pendingKeyMoments(world).length > 0
}
