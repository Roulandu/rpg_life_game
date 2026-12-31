import {FieldBall} from './FieldBall'

type Cut={lane:number;side:number}
export function CutTrace({lane,side}:Cut){
  const x=250+(lane-50)*3.8
  const start=250+side*24
  const arc='M'+start+' 272Q'+(250+side*55)+' 241 '+x+' 126'
  return <g aria-label="切入轨迹" data-lane={lane}>
    <path d={arc} stroke="#09233c" strokeWidth="13" fill="none" opacity=".75"/>
    <path d={arc} stroke="#e5ff58" strokeDasharray="14 7" strokeWidth="7" fill="none"/>
    <path d={'M'+(x-18)+' 137l18 -30 18 30 -18 -6Z'} fill="#e5ff58" stroke="#082341" strokeWidth="3"/>
  </g>
}

type Motion={x:number;y:number;t:number;won?:boolean;ball:number;marker:number}
export function PushBall({x,y,t,won,ball,marker}:Motion){
  const reach=won?0:Math.max(0,(t-.64)/.36)
  const bx=ball+(marker+18-ball)*reach
  const by=y-4-t*18+reach*42
  const kick=Math.sin(Math.PI*t)
  return <>
    {t>0 && <g aria-label={won?'趟过防线':'对手断下球'}>
      <path d={'M267 272 Q'+(x-45)+' 232 '+bx+' '+by} fill="none" opacity={kick*.8}
        stroke={won?'#dcff70':'#ff865e'} strokeWidth="6" strokeLinecap="round"/>
      <g transform={'translate('+bx+' '+by+')'} opacity={kick}>
        <path d="M-12 18L-54 66L-20 20M10 24L47 71L14 18M0 23L-11 88L-6 26" fill="#f4ffab"/>
        <path d="M-9 17l-16 35M13 23l19 39" stroke="#fff" strokeWidth="3"/>
      </g>
    </g>}
    <FieldBall x={bx} y={by} spin={t*690} r={11-4*t+3*reach}/>
  </>
}

export function TrackRun({t,x,y,won,children}:{t:number;x:number;y:number;won?:boolean;children:React.ReactNode}){
  const peak=Math.sin(t*Math.PI)
  const scale=1+peak*.24
  const zoom='translate('+x+' '+y+') scale('+scale+') translate('+(-x)+' '+(-y)+')'
  return <>
    <g transform={zoom}>{children}</g>
    {t>0 && <g opacity={peak*.86} fill={won?'#f1ffac':'#ffb567'}>
      <path d="M0 35L131 98L0 58M500 269L391 216L500 285M40 310L158 204L19 310M500 0L385 99L478 0"/>
      <path d="M0 85L89 124L0 92M500 22L411 98L500 35M0 298L103 226L0 287M500 215L402 193L500 208" fill="white"/>
    </g>}
  </>
}
