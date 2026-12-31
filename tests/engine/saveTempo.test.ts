import {expect,it} from 'vitest'
import {generateKeyMoments} from '../../src/engine/keyMomentGen'
import {createRng} from '../../src/lib'
import {balancePlayer} from '../fixtures/movesBalanceReplay'

const player={...balancePlayer(),position:'GK' as const}
const build=(seed:number)=>({player,minutes:90,isHome:true,rng:createRng(seed)})
it('近射或单刀预先明确一次射正，传中和临场门线不重算',()=>{
  for(let i=0;i<32;i++){
    const all=generateKeyMoments(build(i))
    const danger=all.filter(k=>k.id.includes(':onframe:'))
    expect(danger).toHaveLength(1)
    expect(danger[0].kind).toBe('save')
    expect(danger[0].id).not.toContain(':cross:')
    expect(danger[0].promptZh).toContain('射正')
    expect(generateKeyMoments({...build(i),international:true}).some(k=>k.id.includes(':onframe:'))).toBe(false)
  }
})
it('同样的抽序也不会连续两场在相同位置上演解围',()=>{
  for(let i=0;i<24;i++){
    const first=generateKeyMoments(build(i))
    const second=generateKeyMoments({...build(i),previousKinds:first.map(k=>k.kind)})
    expect(second).toHaveLength(first.length)
    expect(second.some((k,j)=>k.kind==='clearance' && first[j].kind===k.kind)).toBe(false)
    expect(second.some((k,j)=>k.kind==='clearance' && second[j+1]?.kind===k.kind)).toBe(false)
  }
})
