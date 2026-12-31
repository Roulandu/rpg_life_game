import {TargetShot} from './TargetShot'
import {SlowButton} from './TouchPace'
import { ReadPlay } from './ReadPlay'
import { useGameStore } from '../../../store'
import { useState } from 'react'
import { DuelReplay } from './DuelReplay'
import { DuelPitch } from './DuelPitch'
import { ArrowRight } from 'lucide-react'
import { useDeepMatch } from './DuelModes'
import { followsPlan, awakening, sequenceView, type KeyMoment } from '../../../domain'

function openingMove(m:KeyMoment,manual:boolean,practice:boolean) {
  if (!manual || practice || !m.plan || !m.id.includes(':cinema:'))return ''
  return 'seq:1:'+m.plan
}

function useManual(practice: boolean) {
  const mode = useGameStore(s => s.world?.office?.pitch?.mode)
  const deep = useDeepMatch()
  return practice || deep || mode === 'manual'
}

function canSwitch(moment: KeyMoment, practice: boolean) {
  return moment.duel && !practice
}

export function SequenceChoices({ moment, acting, choose, practice = false, fitness = 100 }: {
  practice?: boolean
  fitness?: number
  moment: KeyMoment
  acting: boolean
  choose: (momentId: string, optionId: string) => void
}) {
  const deep = useManual(practice)
  const act = useGameStore(s => s.actOnCareer)
  const [details, reveal] = useState(false)
  const [manual, setManual] = useState(deep)
  const [aim, setAim] = useState(()=>openingMove(moment,manual,practice))
  const view = sequenceView(moment)
  if (!view?.options.length) return null
  const selected = view.options.find(o => o.id === aim)
  return (
    <section className="mt-3 rounded-xl border border-teal/30 bg-teal/5 p-2.5" aria-label="连续攻防">
      <SequenceHeader moment={moment} manual={manual} view={view}
        toggle={canSwitch(moment, practice) ? () => { setManual(!manual); setAim(''); void act({ type: 'controlMode', mode: manual ? 'assist' : 'manual' }) } : undefined} />
      <TargetShot moment={moment}/>
      <FollowUp moment={moment} view={view}/>
      <PlanCue manual={manual} start={setAim} moment={moment} view={view} selected={selected}/>
      {moment.pressureRead && <p className="text-sm font-bold">两人封射门，留意侧翼空当。</p>}
      {manual && !selected && <Overview moment={moment} view={view} aim={setAim} />}
      {manual && <ManualControls moment={moment} charged={view.charged} acting={acting} fitness={fitness}
        selected={selected} submit={id => { setAim(''); choose(moment.id, id) }} />}
      {selected && <button className="btn-ghost min-h-11 w-full" onClick={() => setAim('')}>换招 · {selected.labelZh}</button>}
      <div hidden={!!selected} className="mt-2 grid grid-cols-2 gap-1.5">
        {view.options.map(o => (
          <button
            type="button" key={o.id} disabled={acting} onClick={() => manual ? setAim(o.id) : choose(moment.id, o.id)} aria-pressed={selected === o}
            data-skill={/:(master\w*|arc)$/.test(o.id)}
            className="play-choice min-h-11 rounded-lg border border-teal/30 bg-card px-2 py-1.5 text-left aria-pressed:border-teal aria-pressed:bg-teal/10 disabled:opacity-60"
          >
            <span className="flex items-center justify-between text-sm font-semibold text-text">
              {o.labelZh}<ArrowRight size={13} className="text-teal" />
            </span>
            <span className={manual && !details ? 'sr-only' : 'mt-1 block text-xs text-teal'}>{details && Math.round(o.successChance * 100) + '% · '}{o.descriptionZh.split(' / ')[0]}</span>
            {details && o.successBasisZh && <span className="mt-1 block text-[11px] text-muted">{o.successBasisZh}</span>}
          </button>
        ))}
      </div>
      <button className="min-h-11 text-xs font-bold text-muted" aria-expanded={details}
        onClick={() => reveal(!details)}>{details ? '收起判定数据' : '查看判定数据'}</button>
    </section>
  )
}

type View = NonNullable<ReturnType<typeof sequenceView>>

function Overview({ moment, view, aim }: { moment: KeyMoment; view: View; aim: (id: string) => void }) {
  return moment.sequence?.length ? <DuelReplay moment={moment} /> : <ReadPlay moment={moment} options={view.options} aim={aim} />
}

function SequenceHeader({ moment, toggle, manual, view }: { moment:KeyMoment; toggle?: () => void; manual: boolean; view: View }) {
  return <>
      <div className="field-status"><div className="flex items-center justify-between text-xs font-semibold text-teal">
        {toggle ? <button className="min-h-11 font-bold" aria-pressed={manual}
          onClick={toggle}>{manual ? '手操中 · 切回辅助' : '连续攻防 · 开启手操'}</button> : <span>连续攻防</span>}
        {manual && <SlowButton/>}
        <span>{view.step === 1 ? '1–4 步' : '第 ' + view.step + ' 步'}</span>
      </div><SpiritBar moment={moment} view={view} /></div>
      <div aria-live="polite">
        {view.history.length > 0 && (
          <p className="mt-1 text-xs text-muted">{view.history.join(' → ')}</p>
        )}
        {(!toggle || view.step > 1) && <p className="mt-1 text-sm leading-relaxed text-text">{view.prompt}</p>}
      </div>
  </>
}

function tip(moment:KeyMoment) {
  return !moment.sequence?.length && moment.kind!=='headerDuel'
    ? '点场上标记或下方招式，再亲自出脚。' : '选下一招，精准触球可积攒斗志。'
}

function ManualControls({ moment, charged, acting, fitness, selected, submit }: {
  moment: KeyMoment
  charged: boolean
  acting: boolean
  fitness: number
  selected?: View['options'][number]
  submit: (id: string) => void
}) {
  const [awake, awaken] = useState(false)
  return <>
      {charged && <button className="btn-secondary mt-2 w-full aria-pressed:bg-gold/20"
        disabled={fitness < 4 || acting} aria-pressed={awake} onClick={() => awaken(!awake)}>
        {awake ? '觉醒已开启' : '发动觉醒'} · {moment.duel?.field ? '两次攻防后' : '本次'}体能 −4
      </button>}
      {!selected && <p className="play-tip mt-2 text-xs">{tip(moment)}</p>}
      {selected && !acting && <DuelPitch key={selected.id} moment={moment} option={selected}
        awake={awake && charged} submit={id => { awaken(false); submit(id) }} />}
  </>
}

function SpiritBar({ moment, view }: { moment: KeyMoment; view: View }) {
  const field = moment.duel?.field
  if (!field) return null
  return <div className="spirit-meter my-2 flex flex-wrap justify-between gap-2 text-xs font-bold">
        <span>{view.spirit === 4 ? '觉醒已用' : view.active ? '觉醒 · 剩余 1 次' : '斗志 ' + view.spirit + ' / 2'}</span>
        <span>{awakening[field.role][0]} · 开球体能 {Math.round(field.fitness)}</span>
      </div>
}

function FollowUp({moment,view}:{moment:KeyMoment;view:View}) {
  if(!/:rebound[LR]:/.test(moment.id))return null
  const corner=moment.id.includes(':reboundL:')?'左':'右'
  return <p className="text-xs font-bold text-gold">{view.stage==='loose'?'中卫正赶来封'+corner+'路，抢射或回做！':'录像预警 · 中卫会跟你抢第二点。'}</p>
}

function PlanCue({moment,view,selected,start,manual}:{manual:boolean;start:(id:string)=>void;moment:KeyMoment;view:View;selected?:View['options'][number]}) {
  if(!moment.plan || view.step!==1) return null
  const plan=view.options.find(o=>o.id==='seq:1:'+moment.plan)
  if(!plan) return null
  if (!selected && manual && moment.id.includes(':readback:')) {
    return <div aria-label="本次战术约定" className="mb-1">
      <button type="button" className="w-full min-h-11 bg-lime-300 px-2 text-sm font-black text-slate-950"
        onClick={()=>start(plan.id)}>{moment.minute}′　按约定 · {plan.labelZh.replace('约定 · ','')}　→</button>
    </div>
  }
  const text=selected ? (followsPlan(moment,selected.id)?'符合约定 · '+plan.labelZh.replace('约定 · ',''):'出脚后记为换招，可重选') : '第一脚 · '+plan.labelZh
  return <p className="mb-1 border-l-4 border-lime-400 bg-slate-900 px-2 py-2 text-xs font-bold text-lime-200"
    aria-label="本次战术约定">{moment.minute}′　{text}</p>
}
