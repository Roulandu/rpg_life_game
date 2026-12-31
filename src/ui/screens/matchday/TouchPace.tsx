import {createContext,useContext,useState,type ReactNode} from 'react'

type Tempo={readMode:readonly [boolean,(v:boolean)=>void];slow:boolean;speed:(slow:boolean)=>void;open:boolean;toggle:(open:boolean)=>void}
const Pace=createContext<Tempo|null>(null)

export function MatchPace({children}:{children:ReactNode}){
  const [slow,speed]=useState(false)
  const [open,toggle]=useState(false)
  const readMode=useState(false)
  return <Pace.Provider value={{readMode,slow,speed,open,toggle}}>{children}</Pace.Provider>
}

export function useReadMode(){
  const local=useState(false)
  return useContext(Pace)?.readMode??local
}

export function usePace(){
  const pace=useContext(Pace)
  return pace?.slow ? .35 : 1
}

export function useIntervalChoice(){
  const local=useState(false)
  const pace=useContext(Pace)
  return pace?[pace.open,pace.toggle] as const:local
}

export function SlowButton(){
  const pace=useContext(Pace)
  if(!pace || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return null
  const {slow,speed}=pace
  return <button type="button" aria-pressed={slow} className="min-h-11 min-w-11 shrink-0 text-xs font-bold text-accent"
    onClick={()=>speed(!slow)}>{slow?'恢复原速':'慢镜'}</button>
}
