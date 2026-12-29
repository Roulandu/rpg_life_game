import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { STYLE_TRAINING_BONUS, TRAINING_DESCRIPTIONS, TRAINING_LABELS } from '../../domain'
import type { ExtraAction, Player, TrainingFocus, WorldState } from '../../domain'
import { useGameStore } from '../../store'
import clsx from 'clsx'
import { Modal } from './Modal'
import { MoveSlotPicker } from '../screens/moves/MoveSlotPicker'
import { EXTRA_ACTION_LABELS } from '../labels'

const TRAINING_OPTIONS: TrainingFocus[] = ['physical', 'technical', 'tactical', 'recovery']
const TRADEOFF: Record<TrainingFocus, string> = {
  physical: '增强身体和锐度，体能消耗最大。密集赛程中要留出休息日。',
  technical: '积累锐度并打磨脚下技术，需要消耗体能。',
  tactical: '提升锐度和士气，比身体强化更节省体能。',
  recovery: '补充体能、减少锐度，属性成长也会放慢。',
}
const EXTRA_OPTIONS: ExtraAction[] = ['none', 'rest', 'media', 'agent', 'social', 'family', 'charity', 'camp']

const TONE_STYLES = {
  accent: { box: 'border-accent bg-accent/10', text: 'text-accent' },
  teal: { box: 'border-teal bg-teal/10', text: 'text-teal' },
} as const

interface PlannerOption<T extends string> {
  value: T
  label: string
  description: string
}

interface OptionGridProps<T extends string> {
  title: string
  options: PlannerOption<T>[]
  active: T
  tone: 'accent' | 'teal'
  onSelect: (value: T) => void
}

function OptionGrid<T extends string>({ title, options, active, tone, onSelect }: OptionGridProps<T>) {
  const style = TONE_STYLES[tone]
  return (
    <section>
      <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{title}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={active === option.value}
            onClick={() => onSelect(option.value)}
            className={clsx(
              'rounded-xl border px-3 py-2.5 text-left transition',
              active === option.value ? style.box : 'border-line bg-card-2 hover:border-line',
            )}
          >
            <span className={clsx('block text-xs font-semibold', active === option.value ? style.text : 'text-text')}>
              {option.label}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">{option.description}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function PlannerFooter({ busy, onSave }: { busy: boolean; onSave: (advance: boolean) => void }) {
  return (
    <div className="space-y-2">
      <button type="button" className="btn-primary w-full" disabled={busy} onClick={() => onSave(true)}>
        {busy ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}
        {busy ? '正在推进…' : '保存并推进到下一件事'}
      </button>
      <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => onSave(false)}>
        只保存本周安排
      </button>
    </div>
  )
}

interface WeekPlannerModalProps {
  open: boolean
  world: WorldState
  onClose: () => void
}

interface PlannerBodyProps {
  user?: Player
  training: TrainingFocus
  extra: ExtraAction
  slot: string | null
  onTraining: (value: TrainingFocus) => void
  onExtra: (value: ExtraAction) => void
  onSlot: (value: string | null) => void
}

/** 弹窗主体：三组选择各自成段，伤病提示跟在训练重点后面。 */
function PlannerBody({ user, training, extra, slot, onTraining, onExtra, onSlot }: PlannerBodyProps) {
  return (
    <div className="space-y-4">
      <OptionGrid
        title="训练重点"
        tone="accent"
        active={training}
        onSelect={onTraining}
        options={TRAINING_OPTIONS.map((value) => ({
          value,
          label: TRAINING_LABELS[value],
          description: TRAINING_DESCRIPTIONS[value],
        }))}
      />
      <p className="rounded-xl bg-card-2 p-3 text-sm" aria-live="polite">
        训练取舍 · {user?.injury ? '伤停时以康复为主，训练收益会降低。' : TRADEOFF[training]}
      </p>
      {user?.injury ? (
        <p className="-mt-2 text-[11px] leading-relaxed text-gold">
          你正在伤停中，本周会以恢复为主，训练成长收益较低。
        </p>
      ) : null}
      <OptionGrid
        title="额外安排"
        tone="teal"
        active={extra}
        onSelect={onExtra}
        options={EXTRA_OPTIONS.map((value) => ({
          value,
          label: EXTRA_ACTION_LABELS[value].label,
          description: EXTRA_ACTION_LABELS[value].description,
        }))}
      />
      {(extra === 'charity' || extra === 'camp') && <p className="text-xs text-warn">
        本安排每周重复，直至更改。与职业中心共用一次活动机会，条件不足时跳过且不扣费。
      </p>}
      {user ? <MoveSlotPicker user={user} active={slot} onSelect={onSlot} /> : null}
    </div>
  )
}

function CoachPlan({ world, choose }: { world: WorldState; choose: (value: TrainingFocus) => void }) {
  const p = world.players[world.playerId]
  const suggested = p.injury || p.fitness < 45 ? 'recovery' : STYLE_TRAINING_BONUS[world.clubs[world.clubId].style]
  return (
    <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-accent/10 px-3 py-2 text-xs">
      <div>
        <p className="font-bold text-accent">教练推荐 · {TRAINING_LABELS[suggested]}</p>
        <p className="mt-1 text-muted">已保存 · {TRAINING_LABELS[world.weekPlan.training]}</p>
      </div>
      <button type="button" className="btn-secondary shrink-0 text-xs" onClick={() => choose(suggested)}>采用建议</button>
    </div>
  )
}

export function WeekPlannerModal({ open, world, onClose }: WeekPlannerModalProps) {
  const navigate = useNavigate()
  const setWeekPlan = useGameStore((state) => state.setWeekPlan)
  const advanceToNextEvent = useGameStore((state) => state.advanceToNextEvent)
  const busy = useGameStore((state) => state.busy)
  const [training, setTraining] = useState<TrainingFocus>(world.weekPlan.training)
  const [extra, setExtra] = useState<ExtraAction>(world.weekPlan.extra)
  const [slot, setSlot] = useState<string | null>(world.weekPlan.specialization ?? null)

  const user = world.players[world.playerId]

  async function handleSave(advance: boolean) {
    if (!(await setWeekPlan({ training, extra, specialization: slot }))) return
    if (!advance) {
      onClose()
      return
    }
    const fast = await advanceToNextEvent()
    onClose()
    if (fast?.stopReason === 'matchday') navigate('/match')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!busy}
      title={`安排第 ${world.week} 周`}
      description="训练日按计划执行，比赛日自动让开。只保存可留在今天，快进会在下一件事停下。"
      footer={<PlannerFooter busy={busy} onSave={(advance) => void handleSave(advance)} />}
    >
      <CoachPlan world={world} choose={setTraining} />
      <PlannerBody
        user={user}
        training={training}
        extra={extra}
        slot={slot}
        onTraining={setTraining}
        onExtra={setExtra}
        onSlot={setSlot}
      />
    </Modal>
  )
}
