import {useState} from 'react'
import {strikeStyle,type KeyMoment} from '../../../domain'

type Point={x:number;y:number}
type Style=ReturnType<typeof strikeStyle>
export function presetPower(s:Style,id:string) {
  if(s)return Math.round((s.min+s.max)/2)
  return /:(panenka|lob)$/.test(id)?52:77
}

function notice(s:Style,power:number,pos:Point) {
  if (pos.x<36 || pos.x>64 || pos.y<8 || pos.y>25)return '瞄在门框外'
  if (s && power>s.max)return '力度过大，可能打高'
  if (s && power<s.min)return '发力不足'
  return '可调整力度，或重新瞄准'
}

export function useShotAim(m:KeyMoment,shoot:(p:Point)=>void,reset:()=>void,power:number,{style:s,ready,stamp,press}:{style:Style;ready:React.ReactNode;stamp?:React.ReactNode;press:React.DOMAttributes<HTMLButtonElement>}) {
  const [point,set]=useState<Point>()
  const staged=m.id.includes(':cinema:')
  function aim(p:Point) {
    if (!staged)return shoot(p)
    set(p)
  }
  const direction=point && (point.x<46?'左侧':point.x>54?'右侧':'中路')
  const controls=point && <div aria-label="射门准备" className="mt-1 text-sm">
    <p className="mb-2 font-bold">{direction} · 力度 {power}　{notice(s,power,point)}</p>
    {ready}
    <div className="flex gap-2">
      <button className="btn-ghost min-h-12" onClick={()=>{set(undefined);reset()}}>重新瞄准</button>
      <button {...press} className="btn-primary min-h-12 flex-1 flex-col leading-tight" onClick={()=>shoot(point)}>
        <span>确认射门</span>{stamp}
      </button>
    </div>
  </div>
  return {aim,controls,point,staged}
}


// 短点保留滑杆，长划以球场宽度为参照，适配不同像素密度。
export function swipePower(distance:number,width:number,current:number) {
  if (width<=0 || distance/width<.09)return current
  return Math.min(100,Math.round(30+distance/width*82))
}
