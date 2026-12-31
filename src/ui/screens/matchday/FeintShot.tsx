import {studied,type KeyMoment} from '../../../domain'

export function FeintShot({moment,id,choice,set}:{
  moment:KeyMoment;id:string;choice:number;set:(n:number)=>void
}){
  const side=studied(moment)
  if(!side || /:(lob|panenka)$/.test(id))return null
  return <section aria-label="门将预判" className="my-1">
    <p className="text-xs font-semibold">他看过上场的录像，提防你再打{side<0?'左':'右'}侧。
      {moment.id.includes(':turn:') && '看他的支撑脚，先压这边，再二次蹬地反扑。'}</p>
    <div className="mt-1 flex gap-2">{[20,80].map(x=><button
      key={x} className="btn-secondary min-h-11 flex-1 text-xs" aria-pressed={choice===x}
      onClick={()=>set(choice===x?50:x)}>{choice===x?'取消假射':x===20?'向左假射':'向右假射'}</button>)}</div>
  </section>
}
