import {useFlight} from './useFlight'
import {useKit} from './ReadPlay'
import {PitchGrass} from './PitchGrass'
import {Athlete} from './PlayerFigure'
import {FieldBall} from './FieldBall'

type Props={left:boolean;diveLeft:boolean;success:boolean;corner:boolean}
function outcome(corner:boolean,success:boolean){
  if(corner)return '脚尖解围'
  return success?'截下皮球':'没能封住'
}

function cleared(side:number,corner:boolean,success:boolean){
  if(corner)return {x:side*99,y:107}
  return success?{x:-side*32,y:26}:{x:side*28,y:118}
}

export function LastTackle({left,diveLeft,success,corner}:Props){
  const kit=useKit()
  const time=useFlight()
  const t=Math.min(1,time*1.56)
  const out=Math.max(0,(time*1.56-1)/.56)
  const side=left?-1:1
  const chase=diveLeft?-1:1
  const shift=success?104:66
  const x=250+side*t*t*108
  const y=99+63*t
  const travel=cleared(side,corner,success)
  const reach=250+chase*shift*t
  const contact=t>.93 && success
  const slide=corner?1:.41
  const strike=Math.sin(t*Math.PI*.5)
  const zoom=1+.24*Math.sin(time*Math.PI)
  return <svg role="img" aria-label="最后一人回追" data-side={left?'左':'右'} viewBox="0 0 500 300" className="w-full">
    <g transform={'translate(250 160) scale('+zoom+') translate(-250 -160)'}>
      <PitchGrass horizon={60}/>
      <path d="M33 264H467M71 274L151 99H349L429 274M162 275V255H338V275" stroke="#e3fff4" strokeWidth="5" fill="none"/>
      <path d="M0 110L139 139L0 126M500 52L366 119L500 78M0 253L149 211L0 266" fill="#f9ffa5" opacity={strike}/>
      <Athlete pose={{x:x+side*15,y:y-7,angle:side*16,stride:Math.sin(t*15),kick:1-out,rival:true,shirt:9,color:kit.opponent}}/>
      <path d={'M250 273Q'+reach+' 223 '+reach+' 183'} stroke="#dbff92" strokeWidth="7" fill="none" strokeDasharray="12 9"/>
      <Athlete pose={{x:reach-chase*12,y:251-69*t+17*out,angle:chase*slide*58*strike,stride:-Math.sin(t*14),
        kick:strike,shirt:kit.number,color:kit.color,rival:false}}/>
      {contact && <g transform={'translate('+x+' '+y+')'} fill="#e6ff5d">
        <path d="M-43 -43L-11 -4L-65 19L-14 9L-13 45L1 11L42 37L18 4L64 -26L10 -12L5 -51L-5 -13Z"/>
        <path d={'M0 0L'+travel.x*out+' '+travel.y*out} stroke="#eaff80" strokeWidth="7"/>
      </g>}
      <FieldBall x={x+out*travel.x} y={y+out*travel.y} spin={time*617} r={10+t*4} label={outcome(corner,success)}/>
    </g>
  </svg>
}
