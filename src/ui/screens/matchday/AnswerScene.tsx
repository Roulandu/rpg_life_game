import {displayName,positionGroup,type MatchMemory,type Route,type WorldState} from '../../../domain'
import {useGameStore} from '../../../store'
import art from '../afterGame.png'
import './answerScene.css'

type Props={world:WorldState;memory:MatchMemory}
const routes:Route[]=['link','solo','safe']
const options={
  GK:['你护近角，我盯他的支撑脚。','让他再趟一步，我就出击。','我守门线，等他先出脚。'],
  DEF:['我堵回传，你从另一面上。','他一转身，我就贴上去。','我不跟出去，守住内线。'],
  MID:['你跑向身后，我来送直塞。','让我先引走一个，再往前带。','我先回做，换一侧再打。'],
  FWD:['你敢跑，我就敢传。','再给我一次单挑的机会。','我把球护住，等大家跟上。'],
}

function detail(m:MatchMemory){
  if(!m.minute)return m.reaction==='recover'?'康复期':'赛后'
  const promise=m.kept?'守约':m.kept===false?'临场变招':'回看'
  return m.minute+'′ '+promise
}

function partner(w:WorldState){
  const id=w.office?.pitch?.partner
  if(id && w.clubs[w.clubId].squadIds.includes(id) && w.players[id]?.clubId===w.clubId)return w.players[id]
}

function proposal(w:WorldState){
  const me=w.players[w.playerId]
  const role=positionGroup(me.position)
  const mate=partner(w)
  const labels=['GK','DEF'].includes(role)?['一起协防','抢先出击','守住位置']:['斜插接应','虚晃变向','稳住节奏']
  const voices=[mate?.nameZh??'搭档不在队内',displayName(me),w.clubs[w.clubId].coach.nameZh]
  return routes.map((route,i)=>({route,who:voices[i],title:labels[i],line:options[role][i],blocked:i===0 && !mate}))
}

function Still({index}:{index:number}){
  return <svg viewBox={'3 '+(313.5*index+4)+' 1248 305'} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <image href={art} width="1254" height="1254"/>
  </svg>
}

export function AnswerScene({world:w,memory:m}:Props){
  const act=useGameStore(s=>s.actOnCareer)
  const busy=useGameStore(s=>s.busy)
  const r=w.lastMatch!
  return <section className="locker-reply" aria-label="更衣室里的回答">
    <div><b>更衣室　/　{detail(m)}</b><span>{r.homeGoals} – {r.awayGoals}</span></div>
    {proposal(w).map((a,i)=><button type="button" key={a.route} disabled={busy||a.blocked}
      onClick={()=>void act({type:'nextPlay',route:a.route,match:m.match})}>
      {!a.blocked && <Still index={i}/>}
      <span><small>{a.blocked?'':i===1?'我 · ':'回应 · '}{a.who}</small><strong>{a.title} ↗</strong>
        <em>{a.blocked?'换个办法，等他回来。':a.line}</em></span>
    </button>)}
  </section>
}

export function Answered({world:w,memory:m,route}:{route:Route}&Props) {
  const answer=proposal(w)[routes.indexOf(route)]
  const frame=route==='link'?3:routes.indexOf(route)
  return <section className="locker-answer" aria-label="约定回应" data-route={route}>
    {!answer.blocked && <Still index={frame}/>}
    <p>{m.next?'下场约定':'原约定顺延'} · {answer.title}</p>
    <strong>{route==='solo'?'我 · ':'回应 · '}{answer.who}</strong>
    <p>{answer.blocked?'等搭档归队再执行。':answer.line}</p>
  </section>
}
