import { ComicFrame } from '../ComicFrame'
import { DuelReplay } from '../matchday/DuelReplay'
import { NetCam } from '../matchday/NetCam'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { academyTrial, gifts, sequenceView, talentChoices, type Gift, type KeyMoment } from '../../../domain'
import { academyPreview, useGameStore } from '../../../store'
import { SequenceChoices } from '../matchday/SequenceChoices'
import { CareerArchetypeCard, CareerPositionCard } from './CareerIdentityCards'
import { combinedBonusOf } from './careerChoices'
import { useCareerDraft, type CareerDraft } from './useCareerDraft'

type Preview = ReturnType<typeof academyPreview>

function ChooseStyle({ draft, next }: { draft: CareerDraft; next: (key: Gift) => void }) {
  return <>
    <label className="block font-bold">球衣姓名<input className="input mt-2" value={draft.name} maxLength={18}
      onChange={e => draft.setName(e.target.value)} /></label>
    <CareerPositionCard draft={draft} />
    <CareerArchetypeCard draft={draft} bonus={combinedBonusOf(draft.archetype, draft.background)} />
    <h2 className="font-bold">选定特殊天赋，迎战宿敌</h2>
    {talentChoices(draft.seed).map(key => <button className="card block w-full p-4 text-left" key={key} onClick={() => next(key)}>
      <strong className="text-accent">{gifts[key][0]} →</strong><span className="mt-1 block text-sm">{gifts[key][1]}</span>
    </button>)}
  </>
}

const paths = [
  ['豪门青训', '一线队竞争最强，首秀后需要耐心争取轮换。'],
  ['次级强队', '随队冲击升级，在晋级战里证明自己。'],
  ['小城球队', '同位置竞争通常较小，争取稳定出场。'],
]

function Signing({ preview, sign }: { preview: Preview; sign: (id: string) => void }) {
  const [club, choose] = useState('')
  const busy = useGameStore(s => s.busy)
  const error = useGameStore(s => s.error)
  return <>
    <h2 className="font-bold">三份邀请 · 选择职业起点</h2>
    {preview.offers.map((c, i) => <button key={c.id} disabled={busy} aria-pressed={club === c.id}
      className="card block w-full p-4 text-left aria-pressed:border-teal aria-pressed:bg-teal/10" onClick={() => choose(c.id)}>
      <strong>{paths[i][0]} · {c.nameZh}</strong>
      <p className="mt-1 text-sm">实力 {c.strength.overall} · {paths[i][1]}</p>
    </button>)}
    {club && <section className="space-y-3" aria-live="polite">
      <h2 className="font-bold">首次特训 · {preview.lesson.nameZh}</h2>
      <p className="text-sm">{preview.lesson.levels[0].basisZh}。练到Ⅰ级后，首秀的连续攻防会自动带上这招。</p>
      <button className="btn-primary w-full" disabled={busy} onClick={() => sign(club)}>签约并完成首次特训</button>
    </section>}
    {error && <p role="alert">{error}</p>}
  </>
}

function Scout({ m, rival }: { m: KeyMoment; rival?: string }) {
  const { last, history } = sequenceView(m)!
  const goal = last?.success && (last.option.goalOnSuccess || last.option.assistOnSuccess)
  const advice = scoutLine(m)
  const result = goal ? '2 – 2' : '1 – 2'
  return <section aria-live="polite" className="card space-y-2 p-4">
    <DuelReplay moment={m} />
    <div className="score-reveal">
      {goal && <NetCam home shot={last?.option.id} />}
      <strong className="text-xl font-black italic">终场比分　{result}</strong>
    </div>
    <div className="scout-reveal">
    <h2 className="font-bold">{rival ? '对阵' + rival + ' · 试训结束' : '球探评价'}</h2>
    <p className="text-sm text-muted">{history.join(' → ')}</p>
    <p>{advice}无论结果如何，都能签约。</p></div>
  </section>
}

function scoutLine(m: KeyMoment) {
  const last = sequenceView(m)!.last!
  if (last.success && last.option.assistOnSuccess) return '你看见了空当，也等到了队友启动。'
  if (last.success && last.option.goalOnSuccess) return '门将刚挪了一步，你就出脚了。'
  if (m.duel?.field?.role === 'GK') return '封住角度以后，别急着把球送出去。'
  return last.success ? '先稳住球权，再等下一次机会。' : '再早半步观察队友，试试换条路线。'
}

export function Prologue() {
  const navigate = useNavigate()
  const draft = useCareerDraft()
  const [first, save] = useState<string[]>([])
  const [path, record] = useState<string[]>([])
  const [gift, pick] = useState<Gift>()
  const options = draft.draftOptions()
  const [preview, prepare] = useState<Preview>()
  const m = { ...(preview?.trial ?? academyTrial(0, 'burst', false)), sequence: path }
  const done = sequenceView(m)?.stage === 'done'
  function next(key: Gift) {
    prepare(academyPreview({ ...options, gift: key }))
    save(path)
    record([])
    pick(key)
    window.scrollTo(0, 0)
  }
  async function sign(clubId: string) {
    try {
      await useGameStore.getState().createCareer({ ...options, clubId, gift }, [first, path])
      navigate('/game', { replace: true })
    } catch { /* 创建失败时保留两场输入，由签约区展示错误 */ }
  }
  return <main className="app-shell mx-auto max-w-xl space-y-4 px-4 py-6">
    <nav className="flex justify-between"><Link className="btn-ghost" to="/">返回标题</Link>
      <Link className="btn-secondary" to="/create">跳过引导 · 自由建角</Link></nav>
    <header className="panel-ink flex min-h-36 flex-col justify-end gap-1 rounded-2xl p-4">
      <ComicFrame scene={preview ? 'academy' : 'tunnel'} focus="xMidYMin" />
      <p className="comic-kicker">青训序章　/　{preview ? '决选' : '初试'}　·　{done ? '终场' : '80′　1 – 2'}</p>
      <h1 className="text-2xl font-black">{preview ? '宿敌登场 · ' + preview.rival.name : '最后十分钟，追平比分'}</h1>
      <p className="max-w-[72%] text-sm">{preview ? '用刚选的天赋，试试自己的位置。' : '看准队友的跑位，选招后瞄准亮圈。'}</p>
    </header>
    {done ? <>
      <Scout m={m} rival={preview?.rival.name} />
      <div className="scout-reveal space-y-4">{preview ? <Signing preview={preview} sign={sign} /> : <ChooseStyle draft={draft} next={next} />}</div>
    </> : <SequenceChoices key={m.id} moment={m} practice acting={false} choose={(_, id) => record([...path, id])} />}
  </main>
}
