import {expect,it} from 'vitest'
import {generateKeyMoments} from '../../src/engine/keyMomentGen'
import {createRng} from '../../src/lib'
import {playToKeyMoments} from '../fixtures/matchday'

it('中卫预排三次不同任务，另留临场救险',()=>{
  const {world:w}=playToKeyMoments()
  const player={...w.players[w.playerId],position:'CB' as const}
  for(let i=0;i<25;i++){
    const ms=generateKeyMoments({player,rng:createRng(i),minutes:90,isHome:false,defendPlan:true})
    expect(ms).toHaveLength(3)
    expect(ms.map(m=>m.kind).sort()).toEqual(['clearance','duel','headerDuel'])
    expect(ms.every(m=>m.id.includes(':livefoot:'))).toBe(true)
  }
})
it('连续场次不给同一个人再排点球，保留任务数及角度研究',()=>{
  const {world:w}=playToKeyMoments()
  const player={...w.players[w.playerId],position:'ST' as const}
  for(let i=0;i<25;i++) {
    const ms=generateKeyMoments({player,rng:createRng(i),minutes:90,isHome:false,previousKinds:['penalty'],study:'R'})
    expect(ms.find(m=>m.kind==='penalty')).toBeUndefined()
    expect(ms.length).toBeGreaterThanOrEqual(5)
    expect(ms.some(m=>m.id.includes(':studyR:turn:'))).toBe(true)
  }
})


it.each(['ST','CM'] as const)('%s 替补第二场优先提供不同的三类球，上一场的套路不重排了事',position=>{
  const {world:w}=playToKeyMoments()
  const player={...w.players[w.playerId],position}
  for(let i=0;i<30;i++){
    const ms=generateKeyMoments({player,rng:createRng(i),minutes:24,startMinute:66,isHome:false,
      previousKinds:['longShot','oneOnOne','headerDuel']})
    expect(new Set(ms.map(m=>m.kind)).size).toBe(3)
    expect(ms.every(m=>!['longShot','oneOnOne','headerDuel'].includes(m.kind))).toBe(true)
  }
})
