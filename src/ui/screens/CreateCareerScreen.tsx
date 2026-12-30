import { useRef, useState } from 'react'
import { gifts, talentChoices, type Gift, challenges, POSITION_LABELS, ARCHETYPE_LABELS, BACKGROUND_LABELS } from '../../domain'
import type { ChallengeId } from '../../domain'
import { ChallengeSelect } from '../components/Challenge'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { useGameStore } from '../../store'
import { PageHeader } from '../components/PageHeader'
import {
  CareerArchetypeCard,
  CareerBackgroundCard,
  CareerBasicsCard,
  CareerPositionCard,
} from './create/CareerIdentityCards'
import { CareerAttributeCard } from './create/CareerAttributeCard'
import { CareerClubCard, CareerSeedCard } from './create/CareerStartCards'
import { combinedBonusOf } from './create/careerChoices'
import { useCareerDraft } from './create/useCareerDraft'

const steps = [
  ['你的身份', '首次体验推荐普通生涯。年龄影响成长空间，国籍决定未来代表哪支国家队。'],
  ['位置与风格', '先选场上位置，再选擅长的踢法。默认的技术型中场适合组织进攻。'],
  ['出身与能力', '背景决定初始加成。可直接沿用默认属性，也可以把点数花在擅长的动作上。'],
  ['确认签约', '选择你的第一家俱乐部。竞争越激烈，争取出场机会就越难。'],
]

export function CreateCareerScreen() {
  const [step, setStep] = useState(0)
  const heading = useRef<HTMLDivElement>(null)
  function go(index: number) {
    setStep(index)
    heading.current?.focus()
    heading.current?.scrollIntoView?.({ block: 'start' })
  }
  const navigate = useNavigate()
  const createCareer = useGameStore((state) => state.createCareer)
  const busy = useGameStore((state) => state.busy)
  const [challenge, choose] = useState<ChallengeId | ''>('')
  const draft = useCareerDraft(challenge || undefined)
  const [picked, pick] = useState<Gift>()
  const choices = talentChoices(draft.seed)
  const gift = picked && choices.includes(picked) ? picked : choices[0]

  async function handleSubmit() {
    await createCareer({ ...draft.draftOptions(), gift })
    if (useGameStore.getState().world) navigate('/game')
  }

  return (
    <div className="app-shell px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))] sm:max-w-[var(--focus-max)]">
      <button type="button" className="btn-ghost -ml-2 mb-3 px-2" disabled={busy} onClick={() => step ? go(step - 1) : navigate('/')}>
        <ArrowLeft size={16} /> {step ? '上一步' : '返回'}
      </button>
      <div ref={heading} className="scroll-mt-20" tabIndex={-1} aria-live="polite">
        <div className="mb-4 flex gap-1" aria-hidden="true">
          {steps.map(([label], i) => <div key={label} className={`h-1 flex-1 rounded ${i <= step ? 'bg-accent' : 'bg-line'}`} />)}
        </div>
        <PageHeader eyebrow={`新建生涯　0${step + 1} / 04`} title={steps[step][0]} subtitle={steps[step][1]} />
      </div>
      <div className="space-y-4">
        {step === 0 && <div className="space-y-4">
          <ChallengeSelect value={challenge} onChange={choose} />
          <CareerBasicsCard draft={draft} />
        </div>}
        <div hidden={step !== 1} className="space-y-4">
          {challenge !== 'keeper' && <CareerPositionCard draft={draft} />}
          <CareerArchetypeCard draft={draft} bonus={combinedBonusOf(draft.archetype, draft.background)} />
        </div>
        <div hidden={step !== 2} className="space-y-4">
          <CareerBackgroundCard draft={draft} />
          <fieldset className="space-y-2"><legend className="font-bold">试训发现 · 选择一项天赋</legend>
            {choices.map(key => <button key={key} aria-pressed={gift === key} onClick={() => pick(key)}
              className="flex min-h-11 w-full flex-col rounded-xl border border-line p-3 text-left aria-pressed:border-teal aria-pressed:bg-teal/10">
              <strong>{gifts[key][0]}</strong><span className="text-xs">{gifts[key][1]}</span>
            </button>)}
          </fieldset>
          <CareerAttributeCard draft={draft} />
        </div>
        {step === 3 ? <Signing gift={gift} draft={draft} busy={busy} onSubmit={() => void handleSubmit()} /> : (
          <button className="btn-primary w-full" disabled={step === 2 && !draft.preview.ok} onClick={() => go(step + 1)}>
            下一步
          </button>
        )}
      </div>
    </div>
  )
}


function Signing({ draft, busy, onSubmit, gift }: {
  gift: Gift
  draft: ReturnType<typeof useCareerDraft>
  busy: boolean
  onSubmit: () => void
}) {
  const challenge = draft.challenge
  return (
    <>
      <div className="training-ground rounded-2xl p-5 text-sm">
        <strong className="block text-xl">{draft.draftOptions().name} · {challenge ? challenges[challenge][0] : draft.age + ' 岁'}</strong>
        {POSITION_LABELS[draft.position]} · {ARCHETYPE_LABELS[draft.archetype]} · {BACKGROUND_LABELS[draft.background]}
        <p aria-live="polite" className="mt-2 text-lime-200">天赋 · {gifts[gift][0]}</p>
      </div>
      {challenge && <p className="text-sm text-muted">{challenges[challenge][1]}</p>}
      {challenge !== 'bench' && challenge !== 'rescue' && <CareerClubCard draft={draft} />}
      <details open={draft.seedIssue ? true : undefined}>
        <summary className="min-h-11 py-3 text-sm text-muted">高级设置</summary>
        <CareerSeedCard draft={draft} />
      </details>
      <button
        type="button"
        className="btn-primary w-full"
        disabled={busy || !draft.preview.ok || draft.seedIssue !== null}
        onClick={onSubmit}
      >
        <Sparkles size={16} />
        {busy ? '正在生成世界…' : challenge ? '开始挑战' : '签下第一份合同'}
      </button>
      <p className="pb-4 text-center text-[10px] text-dim">创建后会自动保存到本机。</p>
    </>
  )
}
