import {useState} from 'react'
import {FastForward} from 'lucide-react'

export function SkipRemainder({skip,busy}:{skip:()=>void;busy:boolean}) {
  const [confirm,ask]=useState(false)
  if(!confirm)return <button type="button" className="btn-ghost mt-2 w-full justify-center text-xs" disabled={busy} onClick={()=>ask(true)}>
    <FastForward size={13}/> 跳过剩余回合（按稳妥选择处理）
  </button>
  return <section className="my-2 rounded-lg border border-amber-400 p-2" aria-label="确认托管">
    <p className="text-sm font-bold">本场余下回合都会自动处理，下一场仍用原来的操作模式。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">
      <button className="btn-primary min-h-12" onClick={()=>ask(false)}>继续手操</button>
      <button className="btn-ghost min-h-12" disabled={busy} onClick={skip}>确认托管本场</button>
    </div>
  </section>
}
