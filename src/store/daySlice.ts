import { rehabBlock, recoveryUpdate, shouldPause } from './rehab'
import { DAYS_PER_WEEK, TRAINING_LABELS, fixtureDayOf, weekDayRoles } from '../domain'
import type { Fixture, WeeklyPlan, WorldState } from '../domain'
import {
  dueAppointment,
  playDay,
  getUserFixtureOnDay,
  hasPendingKeyMoments,
  opponentOf,
  startDay,
} from '../engine'
import type { DayResult, FastForwardResult, TurnResult } from '../engine'
import { WEEKDAY_LABELS, formatDateShort } from '../lib'
import { messageOf, persistCurrent } from './helpers'
import { IDLE_PLAYBACK, playbackFor } from './livePlayback'
import type { GameStore, StoreGet, StoreSet, StoreSlice } from './types'

type DaySlice = Pick<GameStore, 'advanceRehab' | 'advanceDay' | 'advanceToNextEvent' | 'setWeekPlan' | 'cancelFastForward' | 'fastForwarding'>

/** 每三天让出主线程。只提交最后一个停点，取消时丢弃临时世界。 */
async function runForward(world: WorldState, get: StoreGet, rehab: boolean): Promise<FastForwardResult | null> {
  const draft = structuredClone(world)
  const days: DayResult[] = []
  const limit = (world.totalWeeks - world.week + 1) * DAYS_PER_WEEK
  while (days.length < limit) {
    if (days.length % 3 === 0) await new Promise(resolve => setTimeout(resolve, 0))
    if (!get().fastForwarding || get().world !== world) return null
    const day = playDay(draft, { autoResolve: false })
    days.push(day)
    if (shouldPause(day, rehab)) {
      return { days, stopReason: day.stopReason, quietDays: days.filter(item=>item.quiet).length }
    }
  }
  throw new Error('赛历没有正常换季，已保留原进度。')
}

function hasUnfinishedMatch(world: WorldState): boolean {
  return hasPendingKeyMoments(world) || world.lastMatch?.status === 'live'
}

function toTurn(world: WorldState, weekPlayed: number, day: DayResult): TurnResult {
  return {
    world,
    match: day.match,
    event: day.event,
    seasonTransition: day.seasonTransition,
    weekPlayed,
    seasonPlayed: day.seasonTransition?.season ?? world.season,
    live: day.live,
  }
}

function upcomingFixture(world: WorldState): Fixture | undefined {
  for (let day = world.day; day <= DAYS_PER_WEEK; day += 1) {
    const fixture = getUserFixtureOnDay(world, day)
    if (fixture) return fixture
  }
  return undefined
}

function matchPreview(world: WorldState): string {
  const fixture = upcomingFixture(world)
  const opponent = fixture ? opponentOf(world, fixture) : undefined
  if (!fixture || !opponent) return '本周没有比赛'
  const day = fixtureDayOf(fixture)
  return `${WEEKDAY_LABELS[day - 1]} ${formatDateShort(world.season, world.week, day)} 有比赛 vs ${opponent.nameZh}`
}

function finalNotice(world:WorldState,fast:FastForwardResult) {
  const r=fast.days.at(-1)?.match
  if(fast.stopReason!=='matchday' || r?.status!=='final')return
  const player=world.players[world.playerId]
  const role=r.userPlayed?'登场 '+r.userMinutes+' 分钟':player.injury?'因伤未登场':'未登场'
  return `第 ${r.week} 周 · ${r.homeName} ${r.homeGoals} – ${r.awayGoals} ${r.awayName} · ${role}`
}

function fastForwardNotice(world: WorldState, fast: FastForwardResult): string {
  const person = dueAppointment(world)
  const finished=finalNotice(world,fast)
  const visit=person && `与${person.nameZh}的约定 · 周日结束前赴约`
  const reason = [finished,visit].filter(Boolean).join(' · ') || matchPreview(world)
  return `推进 ${fast.days.length} 天 · ${fast.quietDays} 个平静日 · ${reason}`
}

/** 停下来时告诉玩家这一天做了什么，避免快进看起来像凭空跳过了几天。 */
function daySummary(world: WorldState): string {
  const roles = weekDayRoles(Object.values(world.fixtures), world.season, world.week, world.clubId)
  const label = WEEKDAY_LABELS[world.day - 1]
  if (getUserFixtureOnDay(world, world.day)) return `${label} · 比赛日`
  if (roles.extraDay === world.day) return `${label} · 活动日`
  if (roles.trainingDays.includes(world.day)) return `${label} · 训练日：${TRAINING_LABELS[world.weekPlan.training]}`
  return `${label} · 休息日`
}

async function commitDay(
  set: StoreSet,
  get: StoreGet,
  day: DayResult,
  weekPlayed: number,
  notice: string | null,
): Promise<DayResult> {
  const world = { ...day.world, updatedAt: new Date().toISOString() }
  const result = toTurn(world, weekPlayed, day)
  const saveId = get().saveId
  set({
    world,
    lastTurn: result,
    seasonTransition: day.seasonTransition ?? get().seasonTransition,
    notice,
    livePlayback: day.live ? playbackFor(world) : IDLE_PLAYBACK,
  })
  const saved = await persistCurrent(set, get, world)
  const activeId = saveId ?? (saved.ok ? saved.summary.id : null)
  if (get().saveId !== activeId) return day
  set({ busy: false })
  await get().refreshSaves()
  if (get().world === world && !day.live && world.week !== weekPlayed) void get().narrateTurn(result)
  return day
}

/** 两种推进共用同一道护栏：先挡住未完成比赛与忙态，再把正文包进同一条错误通道。 */
async function guardedRun<R>(
  set: StoreSet,
  get: StoreGet,
  body: (world: WorldState, weekPlayed: number) => Promise<R>,
): Promise<R | null> {
  const world = get().world
  if (!world || get().busy || world.retired) return null
  if (hasUnfinishedMatch(world)) {
    set({ error: '请先完成今天的比赛。' })
    return null
  }
  set({ busy: true, error: null, notice: null })
  try {
    return await body(world, world.week)
  } catch (error) {
    set({ busy: false, error: `推进失败：${messageOf(error)}` })
    return null
  }
}

async function advanceDay(set: StoreSet, get: StoreGet): Promise<DayResult | null> {
  return guardedRun(set, get, async (world, weekPlayed) =>
    commitDay(set, get, startDay(world), weekPlayed, daySummary(world)),
  )
}

async function advanceToNextEvent(set: StoreSet, get: StoreGet, rehab=false): Promise<FastForwardResult | null> {
  return guardedRun(set, get, async (world) => {
    const blocked = rehab && rehabBlock(world)
    if (blocked) {
      set({busy:false, notice:blocked})
      return null
    }
    const person = dueAppointment(world)
    if (world.day === DAYS_PER_WEEK && person) {
      set({ busy: false, notice: `今天是与${person.nameZh}赴约的最后一天。若要放弃，请选择「推进一天」。` })
      return { days: [], stopReason: 'milestone', quietDays: 0 }
    }
    set({ fastForwarding: true })
    try {
      const fast = await runForward(world, get, rehab)
      const last = fast?.days.at(-1)
      if (!fast || !last) {
        set({ busy: false, notice: '快进已取消，进度未改变。' })
        return null
      }
      set({ fastForwarding: false })
      const played = last.seasonTransition ? world.totalWeeks : last.world.week - Number(last.dayPlayed === 7 && !last.live)
      await commitDay(set, get, last, played, (rehab ? recoveryUpdate : fastForwardNotice)(last.world, fast))
      return fast
    } finally {
      set({ fastForwarding: false })
    }
  })
}

async function setWeekPlan(set: StoreSet, get: StoreGet, plan: WeeklyPlan): Promise<boolean> {
  const world = get().world
  if (!world || world.retired) return false
  const next = { ...world, weekPlan: plan, updatedAt: new Date().toISOString() }
  set({ world: next })
  const saved = await persistCurrent(set, get, next)
  await get().refreshSaves()
  return saved.ok
}

export const createDaySlice: StoreSlice<DaySlice> = (set, get) => ({
  fastForwarding: false,
  cancelFastForward: () => set({ fastForwarding: false }),
  advanceRehab: () => advanceToNextEvent(set, get, true),
  advanceDay: () => advanceDay(set, get),
  advanceToNextEvent: () => advanceToNextEvent(set, get),
  setWeekPlan: (plan) => setWeekPlan(set, get, plan),
})
