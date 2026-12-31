import {type KeyMoment,type passLane} from '../../../domain'
import {useGameStore} from '../../../store'
import {useReceiver} from './ShotFinish'

type Lane=ReturnType<typeof passLane>
function voice(lane:Lane,left:number,right:number,fixed?:boolean) {
  if(lane.closes && fixed)return left+' 号　“先收回来，再找空当！”'
  if(lane.closes)return left+' 号　“都被堵住了，再等一下！”'
  if(lane.swapped)return afterSwitch(lane,left,right)
  if(lane.mark===1)return right+' 号被盯！“左路给我！”'
  if(lane.mark===-1)return left+' 号被盯！“找 '+right+' 号！”'
  if(lane.side===-1)return left+' 号　“我带走他，找 '+right+' 号！”'
  return left+' 号　“这边！往我身前送！”'
}

function afterSwitch(lane:Lane,mate:number,other:number){
  if(lane.mark===1)return mate+' 号被盯，找左路 '+other+' 号！'
  if(lane.mark===-1)return other+' 号被盯，找右路 '+mate+' 号！'
  return lane.side===1?mate+' 号　“我拉到右边，传左！”':mate+' 号　“我换到右路了！”'
}

export function LinkCall({moment,lane,fixed,stop}:{moment:KeyMoment;lane:Lane;fixed?:boolean;stop?:()=>void}){
  const partner=useGameStore(s=>s.world?.office?.pitch?.partner)
  const left=useReceiver()
  const right=useReceiver(true)
  if(moment.plan!=='link'|| !moment.id.includes(':wing:') || !left || !right || left.id!==partner)return null
  return <g aria-label="场上喊话" transform="translate(20 7)">
    <g role="button" aria-label="锁住队友喊话" tabIndex={0} className="cursor-pointer"
      onPointerDown={e=>{e.stopPropagation();stop?.()}} onPointerUp={e=>e.stopPropagation()}
      onPointerMove={e=>e.stopPropagation()} onClick={()=>stop?.()}
      onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();stop?.()}}}>
    <path d="M0 0H425L415 39H151L127 53L131 39H0Z" fill="#071829" stroke="#d9ff57" strokeWidth="2"/>
    <text x="14" y="27" fontWeight="900" fontSize="21" fill="#f5ffb3">{voice(lane,left.number,right.number,fixed)}</text>
    <text x="429" y="28" fontSize="18" fontWeight="900" fill="white">{fixed?'锁':'Ⅱ'}</text>
    </g>
  </g>
}
