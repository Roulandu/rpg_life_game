import { careerAction, foreignOffers, signAbroad, updateChallenge } from '../engine'
import { createLeaguesAndClubs } from '../world'
import type { WorldState } from '../domain'
import { commitSettled, persistCurrent } from './helpers'
import { create } from 'zustand'
import { createAiSlice } from './aiSlice'
import { createCareerSlice } from './careerSlice'
import { createDaySlice } from './daySlice'
import { createFinanceSlice } from './financeSlice'
import { createGrowthSlice } from './growthSlice'
import { createLiveSlice } from './liveSlice'
import { createMatchSlice } from './matchSlice'
import { createPreferenceSlice } from './preferenceSlice'
import { createStaffSlice } from './staffSlice'
import { createUiSlice } from './uiSlice'
import type { GameStore } from './types'

function moveAbroad(w: WorldState, id: string) {
  const offer = foreignOffers(w).find(o => o.id === id || o.loanId === id)
  if (!offer) return null
  const next = createLeaguesAndClubs(w.seed, offer.clubId)
  return signAbroad(w, id, next)
}

export const useGameStore = create<GameStore>()((...args) => ({
  ...createCareerSlice(...args),
  actOnCareer: async action => {
    const [set, get] = args
    const { world, busy } = get()
    if (!world || busy) return false
    const next = structuredClone(world)
    const notice = action.type === 'abroad' ? moveAbroad(next, action.id) : careerAction(next, action)
    if (!notice) {
      set({ error: '当前无法执行这项操作，请检查比赛状态、期限和可用资金。' })
      return false
    }
    updateChallenge(next)
    // 直播时钟会继续前进，先交给它处理庆祝或袖标，避免旧回执回拨分钟。
    if (world.lastMatch?.status === 'live') {
      await commitSettled(set, get, next, notice)
      await get().refreshSaves()
      return true
    }
    const saveId = get().saveId
    next.updatedAt = new Date().toISOString()
    set({ busy: true, notice: null, error: null })
    const saved = await persistCurrent(set, get, next)
    const activeId = saveId ?? (saved.ok ? saved.summary.id : null)
    if (get().saveId !== activeId) return false
    set({ world: next, busy: false, notice: saved.ok ? notice : null })
    await get().refreshSaves()
    return true
  },
  ...createMatchSlice(...args),
  ...createDaySlice(...args),
  ...createGrowthSlice(...args),
  ...createFinanceSlice(...args),
  ...createStaffSlice(...args),
  ...createLiveSlice(...args),
  ...createAiSlice(...args),
  ...createPreferenceSlice(...args),
  ...createUiSlice(...args),
}))
