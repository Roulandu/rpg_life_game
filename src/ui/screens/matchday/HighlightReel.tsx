import {twoSteps} from './ReadWindow'
import {useEffect,useState} from 'react'
import {ChevronLeft,ChevronRight,Play,Pause,RotateCcw} from 'lucide-react'
import {displayName,finalBall,parseTouch,type KeyMoment,type MatchReport} from '../../../domain'
import {Modal} from '../../components/Modal'
import {ReactionFrame,type Pose} from '../ReactionFrame'
import {DuelReplay} from './DuelReplay'
import {NetCam} from './NetCam'
import './highlightReel.css'

function caption(m:KeyMoment) {
  const o=m.outcome!
  if (o.goal) return '进球'
  if (o.assist) return '助攻'
  const mixed=twoSteps(m)
  if(mixed)return mixed
  if (!o.success) return '失手'
  if (finalBall(m,o.optionId)) return '传到'
  if (m.kind==='save') return '扑救'
  if (m.kind==='duel') return '拦截'
  return m.kind==='clearance'?'解围':'成功'
}

function image(m:KeyMoment):Pose {
  const o=m.outcome!
  if (o.goal) return 'goal'
  if (o.assist) return 'assist'
  if (!o.success && !twoSteps(m)) return m.kind==='save'?'beaten':'miss'
  if (m.kind==='save') return 'gloves'
  return m.kind==='duel'?'tackle':'read'
}

function Camera({moment:m,match:r}:{moment:KeyMoment;match:MatchReport}) {
  const player=r.lineups && [...r.lineups.home,...r.lineups.away].find(p=>p.isUser)
  const shot=m.outcome!
  const touch=m.sequence?.at(-1)??shot.optionId
  const goal=r.goals.find(g=>g.minute===m.minute && (g.isUser || g.isUserAssist))
  return <div className="film-shot">
    <div className="film-still">
      <ReactionFrame pose={image(m)}/>
      <strong>{m.minute}′　{caption(m)}</strong>
      {player && <span>#{player.number}　{displayName(player)}</span>}
    </div>
    {(parseTouch(touch) || !!m.sequence?.length) && <DuelReplay moment={m}/>}
    {goal && !parseTouch(touch) && <NetCam shot={shot.goal?shot.optionId:undefined} home={goal.side==='home'}/>}
    <p className="mt-2 text-sm leading-6">{shot.textZh}</p>
  </div>
}

function Transport({next,previous,play,playing,repeat}:{
  next?:()=>void;previous?:()=>void;play?:()=>void;playing:boolean;repeat:()=>void
}){
  return <div className="film-transport">
    <button aria-label="上一球" disabled={!previous} onClick={previous}><ChevronLeft/></button>
    <button onClick={repeat}><RotateCcw size={16}/>重播本球</button>
    {play && <button onClick={play}>{playing?<Pause size={16}/>:<Play size={16}/>}{playing?'暂停连播':'连续播放'}</button>}
    <button aria-label="下一球" disabled={!next} onClick={next}><ChevronRight/></button>
  </div>
}

export function HighlightReel({match}:{match:MatchReport}) {
  const [index,select]=useState(-1)
  const [playing,set]=useState(false)
  const [take,repeat]=useState(0)
  const clips=match.keyMoments?.filter(m=>m.directed && m.outcome).sort((a,b)=>a.minute-b.minute)??[]
  const end=clips.length-1
  function show(i:number) {set(false);select(i)}
  function play() {if(index===end) select(0);set(!playing)}
  useEffect(()=>{
    if(!playing) return
    const timer=window.setTimeout(()=>{
      select(index+1)
      if(index+1>=end) set(false)
    },4400)
    return ()=>window.clearTimeout(timer)
  },[index,playing,end])
  if(!match.userPlayed || match.status!=='final' || !clips.length) return null
  const clip=clips[index]
  return <>
    <div role="group" aria-label="我的比赛集锦" className="film-track">
      <strong>我的集锦</strong>
      {clips.map((m,i)=><button key={m.id} onClick={()=>show(i)} aria-label={'回看 '+m.minute+'′ '+caption(m)}>
        <Play size={12} fill="currentColor"/>{m.minute}′ {caption(m)}
      </button>)}
    </div>
    {clip && <Modal open title="个人回放" description={'第 '+(index+1)+' 球　/　共 '+clips.length+' 球'} onClose={()=>show(-1)}>
      <Camera key={index+'-'+take} match={match} moment={clip}/>
      <Transport previous={index>0?()=>show(index-1):undefined} next={index<end?()=>show(index+1):undefined}
        playing={playing} play={end>0?play:undefined} repeat={()=>{set(false);repeat(take+1)}}/>
    </Modal>}
  </>
}
