import {useKit} from './ReadPlay'
import {PitchGrass} from './PitchGrass'
import {Athlete} from './PlayerFigure'
import {useWindup} from './KeeperRead'
import {PitchGesture} from './PitchGesture'

export function CornerMark({run,side,commit}:{run:number;side:number;commit:(value:number)=>void}) {
  const kit=useKit()
  const {phase,reduce}=useWindup(34)
  const t=reduce?1:Math.min(1,phase/66)
  const cut=run===91?side:-side
  const x=250+cut*(112*t-49*Math.sin(Math.PI*t*1.4))
  const read=(right:boolean)=>commit((right?1:-1)===side?91:92)
  return <section aria-label="角球防守站位">
    <p className="py-2 text-sm font-bold">先卡位 · 看 9 号第二步。来球一侧是前点。</p>
    <PitchGesture commit={read}>
      <svg viewBox="0 0 500 286" role="img" aria-label="中锋反跑" className="w-full rounded-xl">
        <PitchGrass/>
        <path d="M75 285V250H425V285M0 119H500" fill="none" stroke="white" strokeWidth="5"/>
        <path d={'M'+(250+side*247)+' 30Q250 15 250 200'} fill="none" strokeDasharray="7 6" stroke="#fffca4" strokeWidth="4"/>
        <circle cx={250+side*226} cy="31" r="11" stroke="#0a172b" strokeWidth="4" fill="white"/>
        <Athlete pose={{x,y:124+59*t,angle:cut*15,stride:Math.sin(t*14),kick:0,rival:true,shirt:9,color:kit.opponent}}/>
        <Athlete pose={{x:250,y:231,angle:0,stride:.5,kick:0,rival:false,shirt:kit.number,color:kit.color}}/>
        {[-1,1].map(d=><g key={d} transform={'translate('+(250+140*d)+' 216)'}>
          <ellipse rx="50" ry="16" fill="#071a33" stroke="#faff91" strokeWidth="2"/>
          <text y="6" textAnchor="middle" fill="white" fontSize="19" fontWeight="bold">{d===side?'前点':'后点'}</text>
        </g>)}
      </svg>
    </PitchGesture>
    <div className="mt-2 grid grid-cols-2 gap-2">{[91,92].sort((a,b)=>side*(b-a)).map(n=>
      <button key={n} className="btn-secondary min-h-12" onClick={()=>commit(n)}>{n===91?'封前点':'守后点'}</button>)}</div>
  </section>
}
