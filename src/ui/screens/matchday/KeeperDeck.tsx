import type {ReactNode} from 'react'

export function KeeperDeck({children,assist}:{children:ReactNode;assist?:ReactNode}){
  return <div className="keeper-deck">
    <div aria-label="门将时间控制">{children}</div>
    {assist}
  </div>
}
