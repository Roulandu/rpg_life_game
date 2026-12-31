import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {resolveKeyMoment} from '../../src/engine'
import {importWorld,exportWorld} from '../../src/db'

it('带球突破回合标记与假动作恢复不丢失',()=>{
  const {world,report}=playToKeyMoments()
  const m=report.keyMoments![0]
  expect(m.id).toContain(':carry:')
  const id='seq:1:dribble@78,31,65,50,20'
  expect(resolveKeyMoment(world,m.id,id)).toBe(report)
  expect(importWorld(exportWorld(world)).lastMatch?.keyMoments?.[0].sequence).toEqual([id])
})
