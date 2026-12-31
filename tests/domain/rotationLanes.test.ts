import {it,expect} from 'vitest'
import {audition,passAudition} from '../../src/domain/rotation'
import {readyWorld} from '../fixtures/matchday'
it('三球加试随机分配左右中路，始终选中路不可通过',()=>{
  const w=readyWorld(12)
  w.office!.pitch={mode:'manual',club:w.clubId,trial:{path:['block'],line:'解围',success:true,scored:false},
    memories:[{match:'bench',club:w.clubId,season:w.season,minute:0,line:'',response:'',reaction:'bench'}]}
  for(let i=1;i<=36;i++){
    w.seed=i
    const lanes=audition(w)!.map(row=>row.open)
    expect(new Set(lanes).size).toBe(3)
    expect(passAudition(w,[1,1,1])).toBe(false)
    expect(passAudition(w,lanes)).toBe(true)
  }
})
