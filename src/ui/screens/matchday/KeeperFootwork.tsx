import {Athlete} from './DuelPlayers'
import {useKit} from './ReadPlay'

type Contact={delta:number;margin:number}
function drive(clock?:Contact){
  if(!clock)return 0
  const progress=(clock.delta+clock.margin)/(2*clock.margin)
  if(progress<0 || progress>1)return 0
  return .5+Math.sin(progress*Math.PI)*.5
}

export function KeeperFootwork({lean,clock,cross}:{lean:number;clock?:Contact;cross:boolean}){
  const kit=useKit()
  const impulse=drive(clock)
  const x=250+lean*(33+11*impulse)
  const y=249-impulse*(cross?23:13)
  return <>
    {impulse>0 && <g transform={'translate('+x+' 245)'} aria-label="门将蹬地">
      <ellipse cy="2" rx={33+impulse*11} ry="6" fill="#12233c" opacity=".5"/>
      <path d="M-9 0L-57 -24L-39 -7L-69 -10L-32 3L-44 10ZM10 0L44 -28L34 -9L66 -21L40 0L51 6Z"
        fill="#efff64" stroke="#203627" strokeWidth="2"/>
      <path d="M-16 -9L-23 -28M9 -10L16 -32M-27 -5L-43 -19" stroke="white" strokeWidth="4"/>
    </g>}
    <Athlete pose={{x,y,angle:lean*(13+12*impulse),stride:lean*.42+impulse*.65,keeper:true,
      kick:impulse*.6,rival:false,color:kit.color,shirt:kit.number}}/>
  </>
}
