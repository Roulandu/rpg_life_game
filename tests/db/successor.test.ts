import { beforeEach, expect, it, vi } from 'vitest'
import { db, getLastSaveId, listSaves, loadWorld, saveWorld } from '../../src/db'
import { saveSuccessor } from '../../src/db/repository'
import { createSuccessor } from '../../src/world'
import { clearStore } from '../fixtures/storeHarness'
import { parent, heir } from '../fixtures/saveV60'
import { TEST_NOW } from '../fixtures/career'

beforeEach(clearStore)

it('原档缺失、并发更新和最近指针提交失败均不得残留新档', async () => {
  const w = parent()
  const next = createSuccessor(w, heir, TEST_NOW)
  const fork = () => saveSuccessor('old', w, next)
  await expect(fork()).rejects.toThrow()
  await saveWorld({ ...w, updatedAt: '2027-01-01T12:00:00.000Z' }, 'old')
  await expect(fork()).rejects.toThrow()
  await saveWorld(w, 'old')
  const mock = vi.spyOn(db.meta, 'put').mockRejectedValueOnce(new Error('磁盘已满'))
  try {
    await expect(fork()).rejects.toThrow('磁盘已满')
  } finally {
    mock.mockRestore()
  }
  expect(await listSaves()).toHaveLength(1)
  expect(await getLastSaveId()).toBe('old')
  expect(await loadWorld('old')).toEqual(w)
})

it('新档号碰撞时保留原记录，禁止把另一世界的后继档接入', async () => {
  const w = parent()
  const next = createSuccessor(w, heir, TEST_NOW)
  await saveWorld(w, 'old')
  await expect(saveSuccessor('old', w, { ...next, seed: w.seed + 1 })).rejects.toThrow('不匹配')
  const time = vi.spyOn(Date, 'now').mockReturnValue(1800000000000)
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
  try {
    const { id } = await saveSuccessor('old', w, next)
    await expect(saveSuccessor('old', w, next)).rejects.toThrow()
    expect(await getLastSaveId()).toBe(id)
    expect(await listSaves()).toHaveLength(2)
    expect(await loadWorld(id)).toEqual(next)
  } finally {
    random.mockRestore()
    time.mockRestore()
  }
})
