import { expect, it } from 'vitest'
import { netFrame, netPoint } from '../../src/ui/screens/matchday/netFlight'
import { scoringEnd } from '../../src/ui/components/pitchSound'

it('门后镜头从远到近，球撞网才发生局部形变，随后衰减', () => {
  const start = netFrame(0, 1)
  const hit = netFrame(0.85, 1)
  const quiet = netFrame(2.5, 1)
  expect(start.radius).toBeLessThan(hit.radius / 4)
  expect(start.depth).toBe(0)
  expect(hit.depth).toBeGreaterThan(0.12)
  expect(Math.abs(quiet.depth)).toBeLessThan(0.02)
  const near = netPoint(hit.x + 20, hit.y, hit)
  const far = netPoint(590, 205, hit)
  expect(Math.abs(near.x - hit.x - 20)).toBeGreaterThan(Math.abs(far.x - 590))
})

it('两端进球左右互换，现场欢呼跟实际破门方走，不沿用之前的持球位置', () => {
  expect(netFrame(0.6, -1).x + netFrame(0.6, 1).x).toBeCloseTo(600)
  expect(scoringEnd(0, 0, 1, 0)).toBe(1)
  expect(scoringEnd(1, 0, 1, 1)).toBe(0)
  expect(scoringEnd(1, 1, 1, 1)).toBeUndefined()
  expect(scoringEnd(1, 1, 2, 2)).toBe(0.5)
})

it('实录 84′ 的弧线直挂死角采用高位振网，挑射、普通球的飞行弧不同', () => {
  const high = netFrame(0.85, 1, 'topCorner')
  const low = netFrame(0.85, 1)
  expect(high.y).toBeLessThan(low.y - 48)
  expect(high.x).toBeGreaterThan(low.x + 80)
  expect(netFrame(0.85, 1, 'curl')).toEqual(high)
  expect(netFrame(0.35, 1, 'chip').y).toBeLessThan(netFrame(0.35, 1).y)
})
