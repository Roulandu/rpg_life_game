import { afterEach, expect, it, vi } from 'vitest'
import { db, deleteSave, getLastSaveId, saveWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

afterEach(() => vi.restoreAllMocks())

it('回归: 最近存档标记写入失败时保存不会留下半条新档', async () => {
  const w = readyWorld()
  await saveWorld(w, 'original')
  vi.spyOn(db.meta, 'put').mockRejectedValueOnce(new Error('元数据无法写入'))
  await expect(saveWorld(w, 'new')).rejects.toThrow('元数据')
  expect(await db.saves.get('new')).toBeUndefined()
  expect(await getLastSaveId()).toBe('original')
})

it('回归: 删除最近存档标记失败时保留原档', async () => {
  await saveWorld(readyWorld(), 'current')
  vi.spyOn(db.meta, 'delete').mockRejectedValueOnce(new Error('删除失败'))
  await expect(deleteSave('current')).rejects.toThrow('删除失败')
  expect(await db.saves.get('current')).toBeDefined()
})
