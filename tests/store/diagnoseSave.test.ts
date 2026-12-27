import { expect, it } from 'vitest'
import { exportWorld } from '../../src/db'
import { useGameStore } from '../../src/store'
import { readyWorld } from '../fixtures/matchday'

const state = useGameStore.getState

function tamperedText(): string {
  const envelope = JSON.parse(exportWorld(readyWorld(42), 'save:x')) as {
    world: { playerId: string; players: Record<string, { morale: number }> }
    checksum: string
  }
  const user = envelope.world.players[envelope.world.playerId]!
  user.morale = Math.max(0, user.morale - 5)
  envelope.checksum = '0000000000000000'
  return JSON.stringify(envelope)
}

it('store.diagnoseSave 透传体检：只读、不改当前世界与库', async () => {
  const before = state().world
  const report = state().diagnoseSave(tamperedText())
  expect(report.ok).toBe(true)
  expect(report.repairedIssues.some(i => i.code === 'checksum')).toBe(true)
  expect(report.repairedText).toBeTruthy()
  expect(state().world).toBe(before)
})

it('导入修复副本时，即使来源生涯已在库里也只会新增一个存档', async () => {
  const { loadWorld, listSaves, saveWorld } = await import('../../src/db')
  const source = readyWorld(42)
  await saveWorld(source, 'save:x')
  const before = await listSaves()
  const checked = state().diagnoseSave(tamperedText())
  expect(await listSaves()).toEqual(before)
  expect(await state().importFromText(checked.repairedText!)).toBe(true)
  expect(state().saveId).not.toBe('save:x')
  expect(await loadWorld('save:x')).toEqual(source)
  expect(await listSaves()).toHaveLength(before.length + 1)
})
