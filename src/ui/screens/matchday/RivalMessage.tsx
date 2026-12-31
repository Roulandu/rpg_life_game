import {trackedPlayer,type WorldState,type MatchReport} from '../../../domain'
import {useGameStore} from '../../../store'
import art from '../academyPeer.png'
import './rivalMessage.css'

function voice(r:MatchReport){
  if(r.userGoals)return '你的进球，我倒回去看了三遍。第四遍没看完，车开进隧道了。'
  if(r.userAssists)return '我把你助攻的那一帧截下来了。再见面，别想从我这边传过去。'
  if(r.userRating && r.userRating>=7)return '刚才车里有人问我认不认识你。我说，等我们同场那天，你就知道了。'
  return '别急着关掉录像。决选那天，我也是看了五遍才敢抬头的。'
}

function confirmed(w:WorldState){
  if(!w.office || w.retired)return
  const {rival:a,pitch:p}=w.office
  const r=w.lastMatch
  if(!a || a.retired || !p?.trial || !r?.userPlayed || r.status!=='final')return
  if(!trackedPlayer(w,a.id))return
  return {a,p,r}
}

function letter(w:WorldState){
  const context=confirmed(w)
  if(!context)return
  const {a,p,r}=context
  if(r.fixtureId!==p.memories[0]?.match)return
  if(a.lastMatch===r.fixtureId)return {a,frame:a.arc?.state==='peace'?3:2,line:a.meetings[0]}
  if(p.memories.slice(1).some(m=>m.reaction!=='bench'))return
  if(w.players[w.playerId].injury)return {a,frame:3,line:'别赶着复出。我要赢的是能全速冲刺的你。'}
  return {a,frame:0,line:voice(r)}
}

export function RivalMessage({world:w}:{world:WorldState}){
  const msg=letter(w)
  const act=useGameStore(s=>s.actOnCareer)
  const busy=useGameStore(s=>s.busy)
  if(!msg?.line)return null
  const {a,line}=msg
  const frame=a.challenge?1:msg.frame
  const reply=a.arc?.state==='lost'
  return <article className="peer-message" aria-label="决选对手的来信">
    <svg viewBox={'3 '+(313.5*frame+4)+' 1248 305'} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image width="1254" height="1254" href={art}/>
    </svg>
    <div><small>青训决选　/　{a.name}</small>
      <p>{line}</p>
      {a.challenge?<strong>等我们都上场，球场见。</strong>:reply?
        <button disabled={busy} onClick={()=>void act({type:'rivalReply',reply:'peace'})}>碰拳和解 · 士气 +2</button>:
        <details><summary>回消息　·　约他下次同场再比一次</summary>
          <p>下次两人都上场，你赢球且评分达到 7 分，自信 +3。未达成则自信 −1。</p>
          <button disabled={busy} onClick={()=>void act({type:'rivalChallenge'})}>发起同场挑战</button>
        </details>}
    </div>
  </article>
}
