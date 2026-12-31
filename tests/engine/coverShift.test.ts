import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {interceptShot} from '../../src/engine/goalLine'
import {resolveKeyMoment} from '../../src/engine/keyMoments'
import {channelStep} from '../../src/domain'

it('中卫连续补位，对方记住上一轮封路，不再重复五步亮圈',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const goalSide=side==='home'?'away':'home'
  w.office!.pitch={mode:'manual',memories:[],trial:{path:['seq:1:block'],line:'挡出',scored:false,success:true}}
  w.players[w.playerId].position='CB'
  Object.assign(r,{userStarted:true,userMinutes:90,keyMoments:[]})
  const titles=[]
  for (const minute of [26,39,52]) {
    expect(interceptShot(w,r,minute,{goalSide},side)).toBeTruthy()
    const m=r.keyMoments!.at(-1)!
    titles.push(m.titleZh)
    if(minute===26){
      expect(m.id).toContain(':cinema:')
      const line:number[]=[]
      while(line.length<5)line.push(channelStep(m,line).wide?75:25)
      resolveKeyMoment(w,m.id,'shoulder@'+line.join(','),{advance:false,directed:true})
      expect(m.outcome?.success).toBe(true)
    }else{
      if(minute===39)expect(m.promptZh).toMatch(/上次.*(内线|边路)/)
      resolveKeyMoment(w,m.id,'commit@30,57,65,58,51',{advance:false,directed:true})
    }
  }
  expect(new Set(titles).size).toBe(3)
})
