import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, Trophy } from 'lucide-react'
import { careerFilm, type WorldState } from '../../../domain'
import { Modal } from '../../components/Modal'

export function CareerFilm({ world, close }: { world: WorldState; close: () => void }) {
  const [page, setPage] = useState(0)
  const [playing, setPlaying] = useState(true)
  const reels = (world.office?.pitch?.memories ?? []).filter(m => m.minute).slice(0, 5).reverse()
  const chapters = [...careerFilm(world), ...reels.map(m => ({
    label: m.season + ' · 更衣室的记忆', title: m.minute + '′ ' + (world.clubs[m.club]?.nameZh ?? '球场'),
    body: m.line + ' ' + m.response,
  }))]
  const chapter = chapters[page]
  const last = page === chapters.length - 1
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (last) setPlaying(false)
      else setPage(page + 1)
    }, 7000)
    return () => clearTimeout(timer)
  }, [playing, page, last])
  function toggle() {
    if (last && !playing) setPage(0)
    setPlaying(!playing)
  }
  return (
    <Modal open title="生涯纪录片" description={'第 ' + (page + 1) + ' 章 / 共 ' + chapters.length + ' 章'} onClose={close}>
      <article className="relative isolate overflow-hidden rounded-2xl bg-[#0b3029] px-5 py-6 text-white">
        <div aria-hidden className="absolute -top-20 -right-20 -z-10 size-64 rounded-full border border-white/15
          bg-[#15483c] ring-24 ring-[#184639]/40" />
        <Trophy aria-hidden className="absolute top-5 right-5 -z-10 text-[#ffdf96]/20" size={78} strokeWidth={1.2} />
        <p className="text-xs font-semibold tracking-widest text-[#f7d993]">{chapter.label}</p>
        <h3 className="mt-10 text-2xl font-bold">{chapter.title}</h3>
        <p aria-live="polite" className="mt-3 min-h-24 text-sm leading-7 text-white/90">{chapter.body}</p>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/15">
          <div className="h-full bg-[#f7d993]" style={{ width: (page + 1) / chapters.length * 100 + '%' }} />
        </div>
      </article>
      <div className="mt-4 flex items-center justify-between gap-1">
        <button type="button" className="btn-ghost px-1" disabled={!page} onClick={() => setPage(page - 1)}>
          <ChevronLeft size={15} />上一章
        </button>
        <button type="button" className="btn-primary px-2" onClick={toggle}>
          {playing ? <Pause size={15} /> : <Play size={15} />}{playing ? '暂停播放' : last ? '从头播放' : '继续播放'}
        </button>
        <button type="button" className="btn-ghost px-1" disabled={last} onClick={() => setPage(page + 1)}>
          下一章<ChevronRight size={15} />
        </button>
      </div>
    </Modal>
  )
}
