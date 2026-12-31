import {keeperPose,type KeyMoment} from '../../../domain'

export function chipShot(id:string){return /(^|:)panenka(@|$)/.test(id)}

export function chipCycle(raw:number){
  if(raw<=100)return Math.round(raw)
  return Math.max(0,Math.round(100-(raw-100)*100/33))
}

function lean(t:number){
  if(t>=.62)return '中路已空 · 轻挑'
  return t>0?'正在侧移 · 还够得到':'守住中路 · 等他先动'
}

export function ChipRead({m,id,beat,replay}:{m:KeyMoment;id:string;beat:number;replay?:boolean}){
  if(!chipShot(id))return null
  const pose=keeperPose(m,beat)
  const open=pose.t>=.62
  const offset=pose.t*pose.direction*44
  return <div className="mx-2 my-2 text-xs font-bold" aria-label="勺子点球时机" data-open={open}>
    <div className="flex justify-between">
      <span>{replay?'出脚第 '+beat+' 格':'看门将回中'}</span>
      <b className={open?'text-lime-300':'text-orange-300'}>{lean(pose.t)}</b>
    </div>
    <div className="relative my-2 h-2 rounded bg-lime-400">
      <span className="absolute inset-y-0 left-[22.72%] right-[22.72%] bg-slate-600"/>
      <span className="absolute inset-y-0 left-1/2 border-l border-white/50"/>
      <span className="absolute -top-1 h-4 w-2 -translate-x-1/2 rounded-sm border border-slate-900 bg-white" style={{left:(50+offset)+'%'}}/>
    </div>
  </div>
}
