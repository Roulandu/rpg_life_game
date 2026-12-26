import { beforeEach, expect, it } from 'vitest'
import { legacyCareer } from '../fixtures/saveV13'
import { db, exportWorld, loadWorld, saveWorld } from '../../src/db'
import { useGameStore } from '../../src/store/gameStore'
import { clearStore } from '../fixtures/storeHarness'
import { readyWorld } from '../fixtures/matchday'

beforeEach(clearStore)
const game = useGameStore.getState

it('回归: 只预览不改写旧存档', async () => {
  await saveWorld(legacyCareer(13), 'old')
  const original = await db.saves.get('old')
  const result = await game().previewImport(exportWorld(readyWorld(), 'old'))
  expect(result?.local.week).toBe(1)
  expect((await db.saves.get('old'))?.world.version).toBe(13)
  expect(await db.saves.get('old')).toEqual(original)
})

it('回归: 在界面导入时先预览冲突，另存不碰原档', async () => {
  const w = readyWorld()
  await saveWorld(w, 'one')
  w.week = 5
  const file = exportWorld(w, 'one')
  const preview = await game().previewImport(file)
  expect(preview?.local.week).toBe(1)
  expect(preview?.incoming.week).toBe(5)
  await game().importFromText(file, 'copy')
  expect(game().saveId).not.toBe('one')
  expect((await loadWorld('one'))?.week).toBe(1)
})

it('回归: 确认覆盖时能从独立备份恢复之前的进度', async () => {
  const w = readyWorld()
  await saveWorld(w, 'two')
  w.week = 9
  await game().importFromText(exportWorld(w, 'two'), 'replace')
  expect((await loadWorld('two'))?.week).toBe(9)
  const backup = game().saves.find(s => s.id !== 'two')
  expect(backup?.week).toBe(1)
  expect(await game().loadGame(backup!.id)).toBe(true)
  expect(game().world?.week).toBe(1)
})
