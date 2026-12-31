import {useState,type ComponentType} from 'react'
import {keeperPose,manualChoice,parseTouch,strikeStyle,type KeyMoment} from '../../../domain'
import {Keeper} from './DiveKeeper'
import {ChipRead,chipShot} from './ChipRead'
import {StrikeTime} from './PowerShot'
import {FieldBall} from './FieldBall'
import stands from './grandstand.webp'

type Clip={moment:KeyMoment;id:string;success:boolean}
type Props={moment:KeyMoment;id:string;film:ComponentType<Clip>;back:()=>void}
type Aim=NonNullable<ReturnType<typeof parseTouch>>

function Still({m,id,a,beat}:{m:KeyMoment;id:string;a:Aim;beat:number}){
  const pose=keeperPose(m,beat,a.curve)
  const x=40+(a.x-36)*15
  const y=38+(a.y-8)*7
  return <>
    <svg className="w-full rounded-lg" viewBox="0 0 500 215" role="img" aria-label="试踢前的门将站位">
      <image href={stands} width="500" height="142" preserveAspectRatio="xMidYMid slice"/>
      <path d="M0 142H500V215H0Z" fill="#128257"/>
      <path d="M32 156V27H468V156" strokeWidth="7" stroke="white" fill="#172f40bb"/>
      <path d={'M250 201L'+x+' '+y} stroke="#ebff50" strokeDasharray="9 4" strokeWidth="4"/>
      <circle cx={x} cy={y} r="12" stroke="#effe71" strokeWidth="4" fill="#ceff2155"/>
      <Keeper m={m} beat={beat} time={1} fake={a.curve} chip={chipShot(id)} lob={id.endsWith(':lob')}/>
      <FieldBall x={250} y={199} r={14} spin={0}/>
    </svg>
    <div className="mt-2 flex justify-between text-xs">
      <b>门将{pose.hint}</b><span>原球第 {a.timing} 格 · 力度 {a.power}</span>
    </div>
    <ChipRead m={m} id={id} beat={beat}/>
    <StrikeTime style={strikeStyle(m,id)} beat={beat}/>
  </>
}

function kick(a:Aim,key:string,timing:number){
  return key+'@'+[a.x,a.y,a.power,timing,a.curve??50].join(',')+(a.awake?'!':'')
}

export function KeeperFooting({moment:m,id,film:Film,back}:Props){
  const a=parseTouch(id)!
  const key=id.split('@')[0]
  const [beat,set]=useState(a.timing)
  const [sent,play]=useState(false)
  const attempt=kick(a,key,beat)
  const result=sent && manualChoice(m,{...m.options[0],id:key,labelZh:'试踢'},attempt,a.awake)
  return <section className="my-1 rounded-xl bg-slate-950 p-2 text-white" aria-label="时机实验">
    <div className="flex items-center justify-between text-xs font-bold">
      <b className="text-lime-300">模拟 · 不计比分</b>
      <button className="min-h-11 px-2" onClick={back}>看原球</button>
    </div>
    {result?<section aria-label="逐格试踢结果" data-input={attempt}>
      <p className="text-sm font-bold">{result.labelZh}</p>
      <Film moment={m} id={attempt} success={result.successChance===1}/>
      <button className="btn-secondary min-h-11 w-full" onClick={()=>play(false)}>换个时机</button>
    </section>:<>
      <Still m={m} id={key} a={a} beat={beat}/>
      <label className="flex items-center gap-2 text-xs">
        <input type="range" min={0} max={100} aria-label="模拟出脚时机" value={beat} onChange={e=>set(+e.target.value)}
          className="h-11 min-w-0 flex-1 touch-none accent-lime-300"/>
        <b>第 {beat} 格</b>
      </label>
      <button className="btn-primary min-h-11 w-full" onClick={()=>play(true)}>按这一格试踢</button>
    </>}
  </section>
}
