import {useLayoutEffect,useRef} from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import type { WorldState, Route } from '../../../domain'
import { useGameStore } from '../../../store'
import { nextFixtureOf, opponentOfClub } from '../../gameHelpers'
import { ReactionFrame } from '../ReactionFrame'
import './episode.css'

const playbook = {
  attack: {link:'斜插接回传，禁区里再选射门或横传。',solo:'吸引盯防后向空当切入，门前再做决定。',safe:'回传稳住球权，再看哪一侧能打反击。'},
  defense: {link:'队友封回传，你和他夹住持球人，断下后找出球点。',solo:'你先上抢，截住后观察两翼的接应。',safe:'守在球门一侧，等他起脚再封住角度。'},
  keeper: {link:'搭档护住近角。判断来球，拿稳再找反击。',solo:'你先上抢一步，封住射门。拿到球再选快发或短传。',safe:'守在门线看落点，拿稳后再发动反击。'},
}

export function Playbook({route,keeper,defense}:{route:Route;keeper:boolean;defense:boolean}) {
  const plan=playbook[keeper?'keeper':defense?'defense':'attack']
  return <div className="episode-plan" aria-label="战术预演">
    <ReactionFrame pose={route==='link'?'partner':'mentor'}/>
    <p>{plan[route]}</p>
  </div>
}

function progressLabel(w:WorldState) {
  if (w.players[w.playerId].injury) return '康复计划'
  const match=w.lastMatch!
  if (!match.userPlayed) return '本场未登场'
  return '本场评分　' + (match.userRating?.toFixed(1) ?? '—')
}

function Advance() {
  const busy=useGameStore(s=>s.busy)
  const advance=useGameStore(s=>s.advanceToNextEvent)
  const routed=useInRouterContext()
  if (!routed) return null
  return <div className="flex gap-2">
    <Link to="/game" className="btn-ghost min-h-12 text-xs">管理生涯</Link>
    <Link to="/game" role="button" className="btn-primary min-h-12 flex-1" aria-disabled={busy}
      onClick={e=>{if(busy) e.preventDefault();else void advance()}}>继续我的生涯 →</Link>
  </div>
}

export function StoryExit({ world:w }: {world:WorldState}) {
  const panel=useRef<HTMLElement>(null)
  const selected=w.office?.pitch?.route
  const previous=useRef(selected)
  useLayoutEffect(()=>{
    if(selected && !previous.current)panel.current?.scrollIntoView?.({block:'nearest'})
    previous.current=selected
  },[selected])
  const next = nextFixtureOf(w,w.clubId)
  const opponent = next && opponentOfClub(w,next,w.clubId)
  if (!w.lastMatch || w.retired || !next || !opponent) return null
  return <section ref={panel} aria-label="下一战" className="episode-next" style={{scrollMarginBottom:88}}>
    <div className="flex justify-between text-xs font-bold"><span>下一战　/　第 {next.week} 周</span>
      <span>{progressLabel(w)}</span></div>
    <h3><small>{next.homeId===w.clubId?'主场迎战':'客场挑战'}</small>　{opponent.nameZh}</h3>
    <Advance/>
  </section>
}
