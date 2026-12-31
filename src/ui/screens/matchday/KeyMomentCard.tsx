import { SecondAct } from './SecondAct'
import { CutIn } from './CutIn'
import { ReadPlay } from './ReadPlay'
import { DuelPitch } from './DuelPitch'
import { useDeepMatch } from './DuelModes'
import { saveScene, strikeFamily } from '../../../domain'
import { useGameStore } from '../../../store'
import { useState } from 'react'
import { SkipRemainder } from './SkipRemainder'
import { ChevronDown, Sparkles } from 'lucide-react'
import { effectsSummary, successBasisText, type KeyMoment, type KeyMomentOption } from '../../../domain'
import { basisTermsOf } from '../../labels'
import { SequenceChoices } from './SequenceChoices'

function Calculations({ option }: { option: KeyMomentOption }) {
  const terms = basisTermsOf(option.successBasisZh).filter(term => term.kind !== 'move')
  return (
    <>
      {terms.some(term => term.kind === 'counter') && <span className="chip mt-2 text-gold">压制</span>}
      {terms.map(term => <span key={term.text} className="mt-1 block text-xs text-muted">{term.text}</span>)}
      <span className="mt-1 block text-xs leading-relaxed text-muted">{effectsSummary(option)}</span>
    </>
  )
}

function OptionButton({ option, acting, onChoose, expanded }: {
  option: KeyMomentOption
  acting: boolean
  onChoose: (optionId: string) => void
  expanded: boolean
}) {
  const moves = basisTermsOf(option.successBasisZh).filter(term => term.kind === 'move')
  return (
    <button type="button" disabled={acting} onClick={() => onChoose(option.id)}
      className="w-full rounded-xl border border-line bg-card-2 px-3 py-2.5 text-left transition hover:border-teal/60 disabled:opacity-60">
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-text">{option.labelZh}</span>
        <span hidden={!expanded} className="shrink-0 text-xs font-semibold tabular-nums text-accent">
          {successBasisText({ ...option, successBasisZh: undefined })}
        </span>
      </span>
      <span className="mt-0.5 block text-xs leading-relaxed text-muted">{option.descriptionZh}</span>
      {moves.map(term => (
        <span key={term.text} className="chip mt-1 text-teal">
          <Sparkles size={10} /><span>绝技</span><span>{term.text}</span>
        </span>
      ))}
      <span hidden={!expanded}><Calculations option={option} /></span>
    </button>
  )
}

function useInputMode() {
  const fitness = useGameStore(s => s.world?.players[s.world.playerId].fitness)
  const deep = useDeepMatch()
  const manual = useGameStore(s => s.world?.office?.pitch?.mode === 'manual') || deep
  return { fitness, manual }
}

function actionsFor(moment: KeyMoment) {
  if (moment.kind !== 'save' || saveScene(moment) === 'cross') return moment.options
  return moment.options.filter(o => o.id !== 'punch')
}

function previewPitch(moment: KeyMoment, manual: boolean, shot?: KeyMomentOption) {
  return manual && !moment.sequence && !shot && <ReadPlay moment={moment} />
}

function stepKey(active:KeyMoment) {return active.sequence?.length ?? 0}

function useActiveMatch(active:KeyMoment) {
  const match=useGameStore(s=>s.world?.lastMatch)
  return match?.keyMoments?.some(k=>k.id===active.id)?match:undefined
}

export function KeyMomentCard({ active, acting, onChoose, onSkip }: {
  active: KeyMoment
  acting: boolean
  onChoose: (momentId: string, optionId: string) => void
  onSkip: () => void
}) {
  const match=useActiveMatch(active)
  const [expanded, setExpanded] = useState(false)
  const { fitness, manual } = useInputMode()
  const [shot, setShot] = useState<KeyMomentOption>()
  function take(id: string) {
    const o = active.options.find(o => o.id === id)
    if (!manual || !active.duel || !o || /^(duo|relay):/.test(id)) return onChoose(active.id, id)
    setShot(o)
  }
  const opening = !active.sequence?.length
  return (
    <div className="live-moment">
      <CutIn moment={active} match={match} />
      <SecondAct moment={active}/>
      <div className="arena-tools">
        {opening && <p className="text-text">{active.promptZh}</p>}
        {opening && (
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
            className="flex min-h-11 shrink-0 items-center gap-1 text-xs font-medium text-muted">
            {expanded ? '收起计算依据' : '展开计算依据'}
            <ChevronDown size={15} className={expanded ? 'rotate-180' : ''} />
          </button>
        )}
      </div>
      {opening && active.triggerZh && (
        <p hidden={!expanded} className="mt-1 text-xs text-muted">触发条件：{active.triggerZh}</p>
      )}
      {previewPitch(active, manual, shot)}
      <AlternateHint active={active} shot={shot}/>
      {shot && <DuelPitch key={shot.id} moment={active} awake={false}
        option={{ ...shot, id: 'kick:1:' + strikeFamily(active, shot) }}
        submit={id => onChoose(active.id, shot.id + '@' + id.split('@')[1])} />}
      {!shot && <SequenceChoices key={active.id} fitness={fitness} moment={active} acting={acting} choose={onChoose} />}
      {shot && <button type="button" className="btn-ghost min-h-11" onClick={() => setShot(undefined)}>重选打法</button>}
      {opening && (
        <OptionDrawer active={active} acting={acting} shot={!!shot} expanded={expanded} setExpanded={setExpanded} take={take} />
      )}
      <SkipRemainder key={stepKey(active)} skip={onSkip} busy={acting}/>
    </div>
  )
}

function AlternateHint({active,shot}:{active:KeyMoment;shot?:KeyMomentOption}) {
  return active.plan && shot ? <p className="text-sm font-bold text-gold">这是临场换招。要执行约定，请先重选打法。</p> : null
}

function OptionDrawer({active,acting,shot,expanded,setExpanded,take}:{
  active:KeyMoment; acting:boolean; shot:boolean; expanded:boolean
  setExpanded:(value:boolean)=>void; take:(id:string)=>void
}) {
  const [more,reveal]=useState(false)
  return (
        <div className="option-drawer">
        {active.sequence && !shot && <button className="btn-ghost min-h-11 w-full text-xs" type="button"
          aria-expanded={more || expanded} onClick={()=>{reveal(!more);setExpanded(false)}}>
          {more || expanded ? '收起更多打法' : '更多打法'} · {actionsFor(active).length}
        </button>}
        <div hidden={!!shot || (!!active.sequence && !more && !expanded)} className="mt-3 space-y-2 match-alternates">
          {actionsFor(active).map(option => (
            <OptionButton key={option.id} option={option} acting={acting} expanded={expanded}
              onChoose={take} />
          ))}
        </div></div>
  )
}
