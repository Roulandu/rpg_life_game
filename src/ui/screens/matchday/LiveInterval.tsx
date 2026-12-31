import {useState,type ReactNode} from 'react'

export function LiveInterval({children,tip}:{children:ReactNode;tip:string}){
  const [open,toggle]=useState(false)
  return <div className="text-xs">
    <div className="flex items-center justify-between gap-1">
      <span>{tip}</span>
      <button className="min-h-11 shrink-0 font-bold text-teal" type="button"
        aria-expanded={open} onClick={()=>toggle(!open)}>{open?'隐藏实时区间':'显示实时区间'}</button>
    </div>
    {open && children}
  </div>
}
