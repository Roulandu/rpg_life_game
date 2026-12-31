import type {passLane} from '../../../domain'

type Read=ReturnType<typeof passLane>
export function runnerPosition(side:number,progress:number,read:Read,time:number) {
  const span=96+34*progress
  const wide=1-(1-Math.abs(Math.cos(read.phase*Math.PI)))*(1-time)
  const home=read.swapped?-side:side
  const arc=home*27*Math.sin(read.phase*Math.PI)*(1-time)
  return {x:250+wide*span*side,y:150-37*progress+arc}
}

export function Crossing({read}:{read:Read}){
  if(!read.crossing)return null
  return <g aria-label="交叉换位" fill="none" strokeWidth="3" strokeDasharray="8 6">
    <path d="M125 161Q246 70 375 124" stroke="#cfff51"/>
    <path d="M375 161Q246 216 125 124" stroke="#74f4ff"/>
    <path d="M355 103L375 124L344 125M141 142L125 124L156 127" stroke="white" strokeDasharray="none"/>
  </g>
}
