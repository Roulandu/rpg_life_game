import type {KeyMoment} from './matchTypes'

type Path={x:number;curve?:number}
export function curveOffset(time:number,curve:number) {
  return 4*time*(1-time)*(curve-50)
}

/** 检查整段球路的横向极值，避免球越过边线又回到场内。 */
function outside(x:number,curve:number) {
  const peak=.5+(x-50)/(8*(curve-50))
  if(peak<0 || peak>1)return false
  const point=50+(x-50)*peak+curveOffset(peak,curve)
  return point<0 || point>100
}

export function passBend(m:KeyMoment,a:Path,blocked:number) {
  if(!m.id.includes(':cinema:') || m.kind==='save')return
  const curve=a.curve??50
  if(curve===50)return
  const side=a.x<50?-1:1
  if(outside(a.x,curve))return {success:false,hint:'弧度太大，传球出界',out:true}
  const lateral=(a.x+50)/2+curveOffset(.5,curve)
  const clearance=Math.abs(lateral-(50+blocked*16))
  const aligned=(curve-50)*side>0 && Math.abs(a.x-50-side*26)<=12
  const success=aligned && clearance>=15
  return {success,hint:success?'弧线绕过防守':'绕传线路被截',out:false}
}
