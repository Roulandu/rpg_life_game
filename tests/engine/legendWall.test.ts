import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { stadiumCaption } from '../../src/domain'
import { careerAction } from '../../src/engine'
import { legendAction } from '../../src/engine/legendWall'
import { decorated } from '../fixtures/legendWall'

it('入墙、退役封号与看台仪式各一次，原档保留本人号码，球场可见并通过往返', () => {
  const w = decorated()
  const honor = (id: 'join' | 'seal' | 'stand') => careerAction(w, { type: 'legend', id })
  expect(honor('seal')).toBeNull()
  expect(honor('join')).toBeTruthy()
  expect(honor('join')).toBeNull()
  expect(honor('stand')).toBeNull()
  expect(honor('seal')).toBeNull()
  w.retired = true
  expect(honor('seal')).toBeTruthy()
  expect(honor('stand')).toBeTruthy()
  expect(honor('stand')).toBeNull()
  expect(honor('seal')).toBeNull()
  const d = w.office!.wall![0]
  expect(d.number).toBe(w.office!.shirts!.byId[w.playerId])
  expect(stadiumCaption(w, w.clubId, '主场')).toContain(d.name + '看台')
  expect(stadiumCaption(w, 'other', '客场')).toBe('客场')
  expect(importWorld(exportWorld(w)).office!.wall).toEqual([d])
  expect(legendAction(w, 'fake' as 'join')).toBeNull()
})

it('短期、无出场和未达额外门槛不授予荣誉', () => {
  const w = decorated(4)
  w.retired = true
  expect(legendAction(w, 'join')).toBeTruthy()
  expect(legendAction(w, 'stand')).toBeNull()
  expect(legendAction(w, 'seal')).toBeNull()
  expect(legendAction(decorated(3), 'join')).toBeNull()
  const unused = decorated()
  unused.seasonSummaries.forEach(s => { s.appearances = 0 })
  expect(legendAction(unused, 'join')).toBeNull()
})
