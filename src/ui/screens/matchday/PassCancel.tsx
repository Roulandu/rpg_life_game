import {type PointerEvent} from 'react'

export function backAtFeet(e:PointerEvent<SVGSVGElement>){
  const box=e.currentTarget.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width
  const y=(e.clientY-box.top)/box.height
  return y>.72 && Math.abs(x-.5)<=.21
}

export function PassCancel({active}:{active?:boolean}){
  const color=active?'#ff9247':'#deff52'
  return <g aria-label="收回传球" pointerEvents="none">
    <rect x="145" y="224" width="210" height="81" rx="38" stroke={color} strokeWidth="3"
      strokeDasharray={active?'':'9 5'} fill={active?'#52170bbe':'#0414249c'}/>
    <text x="250" y="274" textAnchor="middle" fill={color} fontSize="24" fontWeight="900">{active?'松手取消':'滑回取消'}</text>
  </g>
}
