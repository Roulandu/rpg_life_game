import {parseTouch,type KeyMoment} from '../../../domain'
import {useKit} from './ReadPlay'
import {Athlete} from './PlayerFigure'
import {useFlight} from './useFlight'

const labels={layoff:'后插上做球',short:'任意球短传',cross:'传中争顶'}

export function restartRoute(m:KeyMoment){
  if(m.kind!=='freeKick' || !m.outcome)return
  const key=m.outcome.optionId.split('@')[0]
  if(key==='layoff' || key==='short' || key==='cross')return key
}

type Route=keyof typeof labels
function path(route:Route,t:number,side:number,won:boolean){
  const high=route==='cross'
  const start=route==='layoff'?175:215
  const reach=high?73:route==='short'?138:185
  const pass=Math.min(1,t/.66)
  const finish=(t-.66)>0?(t-.66)/.34:0
  const x=250+side*(high?93:116)
  const y=reach-(high?49:3)
  const dx=won?250-x:side*97
  const dy=won?19-y:55
  return {start,x,y,bx:250+(x-250)*pass+dx*finish,by:start+(y-start)*pass-(high?65:8)*Math.sin(Math.PI*pass)+dy*finish}
}

export function RestartReplay({moment:m,route}:{moment:KeyMoment;route:Route}){
  const t=useFlight()
  const kit=useKit()
  const o=m.outcome!
  const side=(parseTouch(o.optionId)?.x??50)<50?-1:1
  const progress=route==='short' && o.success?Math.min(.66,t):t
  const {x,y,start,bx,by}=path(route,progress,side,o.success)
  const step=Math.min(1,t/.66)
  const ground=route==='cross'?y+49:y+3
  const offset=o.success?0:side*43
  return <figure aria-label="任意球配合回放" data-route={route} className="my-2 overflow-hidden rounded-xl bg-slate-950">
    <svg viewBox="0 0 500 252" className="w-full">
      <rect width="500" height="252" fill="#117354"/>
      <path d="M52 0V109H448V0M186 28V5H314V28Z" fill="none" stroke="#efffff" strokeWidth="3"/>
      <path d={'M250 '+start+'L'+x+' '+y} stroke="#bffaf4" strokeDasharray="6 6" strokeWidth="3"/>
      <Athlete pose={{x:239,y:start+5,kick:1-step,stride:0,angle:10,shirt:kit.number,color:kit.color,rival:false}}/>
      <Athlete pose={{x:x+offset+side*45*(1-step),y:ground+63*(1-step),kick:step,stride:Math.sin(t*8),angle:12,shirt:kit.mate??8,color:kit.color,rival:false}}/>
      <Athlete pose={{x:x+offset-side*43+side*64*(1-step),y:ground-62*(1-step),kick:step,stride:Math.sin(t*10),angle:-15,shirt:5,color:kit.opponent,rival:true}}/>
      {!o.success && <g aria-label="防守触球点">
        <circle cx={x} cy={y} r="22" stroke="#ffca53" strokeWidth="4" fill="none"/>
        <path d={'M'+x+' '+y+'l'+side*97+' 55'} stroke="#ffca53" strokeWidth="4" strokeDasharray="6 5"/>
      </g>}
      <circle cx={bx} cy={by} r="9" fill="#fff" stroke="#072339" strokeWidth="3"/>
    </svg>
    <figcaption className="p-2 text-sm text-white">{labels[route]}　{!o.success && '黄圈是拦截点。'}{o.textZh}</figcaption>
  </figure>
}
