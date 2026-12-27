import type { StateCreator } from 'zustand'
import type {
  AttrKey,
  CareerCreateOptions,
  CareerAction,
  InvestmentKind,
  SaveSummary,
  WeeklyPlan,
  WorldState,
} from '../domain'
import type {
  DayResult,
  FastForwardResult,
  InvestOutcome,
  InvestResult,
  MoveInvestOutcome,
  SeasonTransition,
  StaffHireOutcome,
  TurnResult,
} from '../engine'
import type { ConnectionTestResult } from '../llm'
import type { ColorScheme, ThemePreference } from '../platform'
import type { SaveDiagnosis } from '../db'
import type { LivePlayback, LiveSpeed } from './livePlayback'

export interface GameStore {
  world: WorldState | null
  saveId: string | null
  saves: SaveSummary[]
  lastTurn: TurnResult | null
  seasonTransition: SeasonTransition | null
  busy: boolean
  fastForwarding: boolean
  cancelFastForward: () => void
  hydrated: boolean
  notice: string | null
  error: string | null
  livePlayback: LivePlayback
  aiKeyReady: boolean
  aiKeyHint: string | null
  aiBusy: boolean
  aiError: string | null
  /** 流式叙事的实时前缀；非流式或空闲时为 null，不进入存档。 */
  aiStreamText: string | null
  themePreference: ThemePreference
  systemScheme: ColorScheme
  setThemePreference: (preference: ThemePreference) => void
  setSystemScheme: (scheme: ColorScheme) => void
  toggleTheme: () => void
  clearAiError: () => void
  cancelAi: () => void
  init: () => Promise<void>
  refreshSaves: () => Promise<void>
  startSuccessor: (spec: import('../domain').Successor) => Promise<boolean>
  createCareer: (options: CareerCreateOptions) => Promise<void>
  loadGame: (id: string) => Promise<boolean>
  actOnCareer: (action: CareerAction) => Promise<boolean>
  saveNow: () => Promise<boolean>
  removeSave: (id: string) => Promise<boolean>
  advance: (plan: WeeklyPlan) => Promise<TurnResult | null>
  advanceDay: () => Promise<DayResult | null>
  advanceToNextEvent: () => Promise<FastForwardResult | null>
  setWeekPlan: (plan: WeeklyPlan) => Promise<boolean>
  investExp: (attrKey: AttrKey, points: number) => Promise<InvestOutcome | null>
  investMoveExp: (moveId: string) => Promise<MoveInvestOutcome | null>
  investMoney: (kind: InvestmentKind, principal: number) => Promise<InvestResult | null>
  redeemInvestment: (investmentId: string) => Promise<InvestResult | null>
  hireTeamMember: (candidateId: string) => Promise<StaffHireOutcome | null>
  releaseTeamMember: (staffId: string) => Promise<boolean>
  resolveKeyMoment: (momentId: string, optionId: string) => Promise<void>
  skipKeyMoments: () => Promise<void>
  finishLiveMatch: () => Promise<void>
  startLivePlayback: () => void
  tickLiveMatch: () => Promise<void>
  pauseLivePlayback: () => void
  resumeLivePlayback: () => void
  setLiveSpeed: (speed: LiveSpeed) => void
  jumpToNextKeyMoment: () => Promise<void>
  continueAfterMoment: () => void
  narrateTurn: (result: TurnResult) => Promise<void>
  resolveChoice: (eventId: string, choiceId: string) => Promise<void>
  updateSettings: (patch: Partial<WorldState['settings']>) => void
  setApiKey: (key: string, remember: boolean) => Promise<void>
  clearApiKey: () => Promise<void>
  testAi: () => Promise<ConnectionTestResult>
  sendChat: (message: string) => Promise<void>
  previewImport: (text: string) => Promise<{ local: SaveSummary; incoming: SaveSummary } | null>
  importFromText: (text: string, mode?: 'copy' | 'replace') => Promise<boolean>
  /** 只读体检旧存档：不写库、不改原文；修复副本由 UI 另存下载。 */
  diagnoseSave: (text: string) => SaveDiagnosis
  exportCurrent: () => Promise<void>
  dismissSeason: () => void
  clearLastTurn: () => void
  setNotice: (notice: string | null) => void
  setError: (error: string | null) => void
}

export type StoreSlice<T> = StateCreator<GameStore, [], [], T>

export type StoreSet = (
  partial: Partial<GameStore> | ((state: GameStore) => Partial<GameStore>),
) => void

export type StoreGet = () => GameStore
