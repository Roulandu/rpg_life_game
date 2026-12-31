import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {preparePlan} from '../../src/engine/pitchStory'
import {carriesBall,type KeyMoment} from '../../src/domain'

it('前锋约定虚晃只落在可操作的地面回合，角球不算临时换招',()=>{
  const {world:w,report:r}=playToKeyMoments()
  w.players[w.playerId].position='ST'
  w.office!.pitch={mode:'manual',route:'solo',club:w.clubId,memories:[]}
  const air:KeyMoment={...r.keyMoments![0],id:'km:air:attack:km:read:carry:lanes:craft:wing:readback:77',sequence:[],kind:'headerDuel'}
  delete air.plan
  r.keyMoments=[air]
  preparePlan(w,r)
  expect(air.plan).toBeUndefined()
  const ground:KeyMoment={...air,kind:'oneOnOne',id:'km:read:carry:lanes:craft:wing:readback:80'}
  r.keyMoments.push(ground)
  preparePlan(w,r)
  expect(ground.plan).toBe('solo')
  expect(carriesBall(ground,'seq:1:solo')).toBe(true)
})
