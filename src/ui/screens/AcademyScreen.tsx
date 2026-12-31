import { useState } from 'react'
import { Link } from 'react-router-dom'
import { gifts, sequenceView, type Gift, type KeyMoment } from '../../domain'
import { NetCam } from './matchday/NetCam'
import { DuelReplay } from './matchday/DuelReplay'
import { SequenceChoices } from './matchday/SequenceChoices'

function trial(turn: number, gift: Gift, defending: boolean): KeyMoment {
  const id = 'trial-' + turn
  return {
    id, minute: 80, kind: defending ? 'duel' : 'throughBall', titleZh: '青训对抗', promptZh: '',
    options: [{ id, labelZh: '试训', successChance: 0.55, ratingOnSuccess: 0, ratingOnFail: 0,
      descriptionZh: '', moraleOnSuccess: 0, moraleOnFail: 0 }],
    defaultOptionId: id, sequence: [], roll: [0.52, 0.75, 0.63, 0.3][turn % 4],
    duel: { gift, vision: 61, burst: 64, ice: 55, shield: 59,
      field: { role: defending ? 'DEF' : gift === 'vision' ? 'MID' : 'FWD', fitness: 87,
        pressure: turn % 2 ? 82 : 54, keeper: 74, carry: 0, technique: true } },
  }
}

export function AcademyScreen() {
  const [turn, rotate] = useState(0)
  const [gift, pick] = useState<Gift>('burst')
  const [defense, defend] = useState(false)
  const [path, record] = useState<string[]>([])
  const m = { ...trial(turn, gift, defense), sequence: path }
  const view = sequenceView(m)!
  const last = view.last
  const scored = last?.success && (last.option.goalOnSuccess || last.option.assistOnSuccess)
  const done = view.stage === 'done'
  function again() { rotate(turn + 1); record([]) }
  return <main className="app-shell mx-auto max-w-xl space-y-4 px-4 py-6">
    <header className="flex items-center justify-between"><Link className="btn-ghost" to="/">返回标题</Link>
      <Link className="btn-secondary" to="/create">新建生涯 →</Link></header>
    <div className="rounded-2xl bg-[#0b2630] p-5 text-white">
      <p className="text-xs font-bold tracking-widest text-lime-200">青训试训　/　最后十分钟</p>
      <h1 className="mt-2 text-2xl font-black">{defense ? '断球，打出反击' : '用一次进攻扳平比分'}</h1>
      <p className="mt-3 font-mono text-lg">80′　青训队　{scored ? '2' : '1'} – 2　预备队</p>
      <p className="mt-2 text-xs text-slate-300">独立练习 · 不影响已有生涯，可自由切换天赋</p>
    </div>
    {!path.length && <div className="space-y-2">
      <div className="flex gap-2">{['持球进攻', '防守反击'].map((text, i) =>
        <button key={text} className="btn-secondary flex-1 aria-pressed:border-teal" aria-pressed={defense === !!i}
          onClick={() => defend(!!i)}>{text}</button>)}</div>
      <label className="block text-sm">试用天赋
        <select className="input mt-1 min-h-11" value={gift} onChange={e => pick(e.target.value as Gift)}>
          {Object.entries(gifts).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label><p className="text-xs text-muted">{gifts[gift][1]}</p>
    </div>}
    {done ? <TrialResult m={m} again={again} scored={!!scored} /> : <SequenceChoices key={m.id + m.kind} moment={m} practice acting={false}
      choose={(_, id) => record([...path, id])} />}
  </main>
}

function TrialResult({ m, again, scored }: { m: KeyMoment; again: () => void; scored: boolean }) {
  const view = sequenceView(m)!
  const last = view.last!
  return <section className="card space-y-3 p-4" aria-live="polite">
      <h2 className="text-xl font-bold">{scored ? '扳平了！' : '本次对抗结束'}</h2>
      <DuelReplay moment={m} />
      {scored && <NetCam home shot={last.option.id} />}
      <p className="text-sm">最终成功率 {Math.round(last.option.successChance * 100)}% · 本次判定 {Math.round(last.roll * 100)}%</p>
      {view.history.map((line, i) => <p className="text-sm" key={i}>{line}</p>)}
      <p>{scored ? '记住这次配合，去职业赛场试试。' : '瞄准亮圈积攒斗志。对手提前封堵时，试试变线或传切。'}</p>
      <button className="btn-primary w-full" onClick={again}>再战一次</button>
    </section>
}
