import { beforeEach, expect, it } from 'vitest'
import { saveWorld, getLastSaveId, loadWorld, listSaves } from '../../src/db'
import { useGameStore } from '../../src/store'
import { startSuccessor } from '../../src/store/successor'
import { clearStore } from '../fixtures/storeHarness'
import { parent, retire, heir } from '../fixtures/saveV60'

beforeEach(clearStore)
it('防止双击、写入后切档，三份存档独立可读取', async () => {
  const { getState, setState } = useGameStore
  expect(await startSuccessor(setState, getState, heir)).toBe(false)
  const w = parent()
  setState({ world: w, saveId: 'old' })
  const fork = () => getState().startSuccessor(heir)
  expect(await fork()).toBe(false)
  expect(getState().saveId).toBe('old')
  await saveWorld(w, 'old')
  expect(await Promise.all([fork(), fork()])).toEqual([true, false])
  const id = getState().saveId!
  const second = retire(structuredClone(getState().world!))
  await saveWorld(second, id)
  setState({ world: second })
  expect(await fork()).toBe(true)
  expect(await getLastSaveId()).toBe(getState().saveId)
  expect(await listSaves()).toHaveLength(3)
  expect(await loadWorld('old')).toEqual(w)
  expect(await loadWorld(id)).toEqual(second)
  expect(getState().world!.retired).toBeFalsy()
})
