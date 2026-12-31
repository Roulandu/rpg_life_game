import type {KeyMoment,KeyMomentOption} from '../../../domain'
import './fieldFocus.css'

type Play = KeyMomentOption | undefined
type Aim = (id:string)=>void
type Dot = {item:Play; x:number; y:number; name:string; cue:string}

function attack(options:KeyMomentOption[],route:Play,right:boolean,pass:Play):Dot[] {
  const by=(name:string)=>options.find(o=>o.id.endsWith(':'+name))
  const carry=by('solo')??by('dribble')
  const recycle=by('safe')
  return [
    {item:by('long'),x:50,y:19,name:'点球门起脚',cue:'远射'},
    {item:recycle??pass,x:right?82:27,y:right?62:34,name:'点选接应队友',cue:recycle?'回传':'传球'},
    {item:carry,x:right?25:63,y:70,name:'点空当突破',cue:carry===route?'虚晃':'突破'}
  ]
}

function defend(options:KeyMomentOption[],route:Play,m:KeyMoment):Dot[] {
  const by=(name:string)=>options.find(o=>o.id.endsWith(':'+name))
  const clear=m.kind==='clearance'
  const line=route??by('block')
  const cue=line?.labelZh.replace('约定 · ','')??'封堵'
  return [
    {item:by('anticipate'),x:51,y:40,name:clear?'点前场长传':'点来球抢断',cue:clear?'长传':'抢先'},
    {item:line,x:clear?21:31,y:74,name:(clear?'点接应点执行约定':'点门线')+cue,cue}
  ]
}

export function PitchTargets({moment,options,aim,pass,right}:{
  moment:KeyMoment;options:KeyMomentOption[];aim:Aim;pass?:Play;right:boolean
}){
  const route=options.find(o=>o.id==='seq:1:'+moment.plan)
  const defense=moment.kind==='clearance'||options.some(o=>o.id==='seq:1:block')
  const dots=defense?defend(options,route,moment):attack(options,route,right,pass)
  return <div role="group" aria-label="场上选招" className="field-targets">
    {dots.map(({item,x,y,name,cue})=>item&&<button key={item.id} type="button" onClick={()=>aim(item.id)}
      style={{left:x+'%',top:y+'%'}} aria-label={name} data-plan={item===route}>
      <span>{item===route?'★ ':''}{cue}</span>
    </button>)}
  </div>
}
