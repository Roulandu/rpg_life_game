import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('回归: 导出不为排版重复写入大量空白，保留全部数据', () => {
  const w = readyWorld()
  const file = exportWorld(w)
  expect(file.length).toBe(JSON.stringify(JSON.parse(file)).length)
  expect(importWorld(file)).toEqual(w)
})
