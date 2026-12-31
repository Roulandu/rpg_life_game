import {useState} from 'react'
import {baitSide,controlWindow,defenseCredit,parseTouch,timedDefense,type KeyMoment} from '../../../domain'
import {KickCloseup} from './KickCloseup'

function firstAction(m:KeyMoment){
  if(!m.directed || m.kind!=='duel' || !m.outcome)return
  const id=m.sequence?.[0]??m.outcome.optionId
  const key=id.split('@')[0]
  const bait=baitSide(m)
  if(!bait || !timedDefense(m,key) || key.endsWith(':jockey'))return
  const aim=parseTouch(id)
  if(!aim?.advanced)return
  const clock=controlWindow(m,key)
  return {bait,actual:aim.x<50?'左':'右',run:clock.run,won:defenseCredit(m)!.won,
    gap:aim.timing-clock.timing,margin:clock.radius+3}
}

function call(a:NonNullable<ReturnType<typeof firstAction>>){
  if(a.won)return '识破了，第一下就断球'
  if(a.actual!==a.run)return '跟了第一步，被他晃开'
  if(Math.abs(a.gap)<=a.margin)return '判断正确，没能抢下球'
  return a.gap<0?'方向对了，出脚早了':'方向对了，出脚晚了'
}

export function FilmPayoff({moment}:{moment:KeyMoment}){
  const [early,change]=useState(false)
  const a=firstAction(moment)
  if(!a)return null
  const direction=early?a.bait:-a.bait
  return <section aria-label="对手那一招" className="my-2 flex items-center gap-2 rounded-xl border-l-4 border-lime-300 bg-slate-900 p-2 text-white">
    <div className="w-2/5 shrink-0">
      <KickCloseup defense blind direction={direction} turn={early?.42:1} hit={!early}/>
      <button type="button" className="min-h-11 w-full text-sm font-bold text-lime-200"
        onClick={()=>change(!early)}>{early?'看第二步':'看第一步'}</button>
    </div>
    <div className="text-xs leading-5">
      <b className="text-teal">对手那一招　/　{moment.minute}′</b>
      <p>{early?'佯攻':'切向'}{direction===1?'右':'左'}侧 · 我封{a.actual}路</p>
      <strong className="text-sm">{call(a)}</strong>
      {!a.won && moment.outcome?.success && <p className="text-lime-200">接着回防，补救成功</p>}
    </div>
  </section>
}
