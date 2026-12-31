import { useState } from 'react'
import { aimedOption, strikeFamily, type KeyMoment } from '../../../domain'
import { DuelPitch } from './DuelPitch'
import { DuelReplay } from './DuelReplay'

function practice(original: KeyMoment, input: string) {
  const option = aimedOption(original,input)
  if (!option || !original.outcome) return
  const success = option.successChance === 1 || original.roll < option.successChance
  return { ...original, outcome: { ...original.outcome, optionId:input, success, textZh:option.labelZh } }
}

export function Rehearse({ moment }: { moment: KeyMoment }) {
  const [open, show] = useState(false)
  const [input, record] = useState('')
  const original = moment.outcome
  if (!moment.id.startsWith('km:defense:close:line:') || !original || original.success) return null
  const shot = moment.options.find(o=>o.id===original.optionId.split('@')[0])
  if (!shot) return null
  const replay = practice(moment,input)
  const key = 'kick:1:' + strikeFamily(moment,shot)
  return <section className="my-2 text-sm">
    <button type="button" className="btn-secondary min-h-11 w-full" aria-expanded={open}
      onClick={()=>show(!open)}>{open ? '返回正式比赛' : moment.minute+'′ · 重练这次失球'}</button>
    {open && <div className="my-2 rounded-xl border border-teal/50 p-2">
      <p className="text-xs font-bold">录像训练 · 正式比分和评分保持不变</p>
      {!replay && <DuelPitch moment={moment} option={{...shot,id:key}} awake={false}
        submit={id=>record(shot.id+'@'+id.split('@')[1])} />}
      {replay && <>
        <p className="my-2 font-bold">练习结果 · {replay.outcome.success ? '扑出去了！' : '没能碰到球'}</p>
        <DuelReplay moment={replay}/>
        <button type="button" className="btn-secondary min-h-11 w-full" onClick={()=>record('')}>再练一次</button>
      </>}
    </div>}
  </section>
}
