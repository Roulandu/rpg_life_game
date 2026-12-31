import {createdChance,type MatchReport} from '../../../domain'

export function ChanceBreakdown({match,role}:{match:MatchReport;role:string}){
  if(!role.startsWith('创造机会'))return null
  const chances=(match.keyMoments??[]).flatMap(m=>{
    const label=createdChance(m)
    return label?[m.minute+'′ '+label]:[]
  })
  if(role!=='创造机会 × '+chances.length)return null
  return <div aria-label="机会明细" className="border-l-2 border-teal pl-3 text-xs leading-6">
    <p>助攻、成功直塞或传中、传给队友完成射门，每回合只计一次。</p>
    {chances.length>0 && <p className="font-bold">{chances.join('　')}</p>}
  </div>
}
