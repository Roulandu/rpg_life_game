import {createContext,useContext} from 'react'

export const StopChoice=createContext<(()=>void)|null>(null)

export function ReadModeMenu(){
  const select=useContext(StopChoice)
  if(!select)return null
  return <button type="button" onClick={select} className="read-choice btn-secondary min-h-12 flex-col px-1 text-xs">
    <span>触球定格</span><span>选边直接出手</span>
  </button>
}
