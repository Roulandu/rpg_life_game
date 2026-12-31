import type { Celebration } from './celebration'
import type { Id, Position } from './types'

export type FixtureStatus = 'scheduled' | 'live' | 'played'

export interface Fixture {
  id: Id
  competitionId: Id
  neutral?: boolean
  decider?: { winnerId: Id; extra?: [number, number]; penalties?: [number, number] }
  season: number
  week: number
  round: number
  day?: number
  homeId: Id
  awayId: Id
  status: FixtureStatus
  homeGoals?: number
  awayGoals?: number
  report?: MatchReport | null
}

export type MatchSide = 'home' | 'away'

export type BeatKind = 'attack' | 'shot' | 'corner' | 'foul' | 'offside'

export type MatchEventType =
  | 'goal'
  | 'assist'
  | 'chance'
  | 'save'
  | 'card'
  | 'injury'
  | 'sub'
  | 'info'
  | 'fulltime'
  | BeatKind

export interface MatchEventLine {
  minute: number
  type: MatchEventType
  text: string
  isUser?: boolean
  side?: MatchSide
}

export interface MatchStatLine {
  possession: number
  shots: number
  shotsOnTarget: number
  corners: number
}

export interface MatchStats {
  home: MatchStatLine
  away: MatchStatLine
}

export interface MatchLineupPlayer {
  id: Id
  name: string
  /** 中文显示名；旧存档的报告里没有该字段，显示时回落 name。 */
  nameZh?: string
  number: number
  position: Position
  isUser: boolean
}

export interface MatchLineups {
  home: MatchLineupPlayer[]
  away: MatchLineupPlayer[]
}

export interface MatchGoal {
  celebration?: Celebration
  minute: number
  side: 'home' | 'away'
  scorerId: Id
  scorerName: string
  assistId?: Id
  assistName?: string
  isUser?: boolean
  isUserAssist?: boolean
  fromKeyMoment?: boolean
}

export interface MatchLiveState {
  possession: MatchSide
  ballX: number
  carrierId?: Id
  pendingKickoff?: MatchSide
}

export type LiveTrackKind = 'pass' | 'carry' | 'shot' | 'turnover'

export interface LiveTrackStep {
  kind: LiveTrackKind
  side: MatchSide
  ballX: number
  carrierId?: Id
}

export interface MatchReport {
  fixtureId: Id
  season: number
  week: number
  homeId: Id
  awayId: Id
  homeName: string
  awayName: string
  status: 'live' | 'final'
  currentMinute: number
  liveState?: MatchLiveState
  homeGoals: number
  awayGoals: number
  halfTimeHomeGoals?: number
  halfTimeAwayGoals?: number
  goals: MatchGoal[]
  userPlayed: boolean
  userStarted: boolean
  userMinutes: number
  userGoals: number
  userAssists: number
  userRating: number | null
  userPosition: Position | null
  events: MatchEventLine[]
  motmName: string
  motmRating: number
  attendance: number
  keyMoments?: KeyMoment[]
  mediaReaction?: string
  stats?: MatchStats
  lineups?: MatchLineups
  bandPass?: { minute: number; id: Id }
  armband?: { minute: number; id: Id; name: string }[]
}

export type KeyMomentKind =
  | 'bigChance'
  | 'penalty'
  | 'throughBall'
  | 'duel'
  | 'save'
  | 'clearance'
  | 'freeKick'
  | 'headerDuel'
  | 'oneOnOne'
  | 'counterAttack'
  | 'cross'
  | 'longShot'

export interface KeyMomentOption {
  id: string
  labelZh: string
  descriptionZh: string
  successChance: number
  successBasisZh?: string
  signature?: boolean
  ratingOnSuccess: number
  ratingOnFail: number
  goalOnSuccess?: boolean
  assistOnSuccess?: boolean
  coachOnSuccess?: number
  coachOnFail?: number
  moraleOnSuccess?: number
  moraleOnFail?: number
}

export interface KeyMomentOutcome {
  optionId: string
  success: boolean
  textZh: string
  ratingDelta: number
  moraleDelta: number
  coachDelta: number
  goal: boolean
  assist: boolean
}

export interface KeyMoment {
  id: string
  minute: number
  kind: KeyMomentKind
  titleZh: string
  promptZh: string
  options: KeyMomentOption[]
  defaultOptionId: string
  roll: number
  triggerZh?: string
  scout?: number
  directed?: boolean
  plan?: import('./pitchStory').Route
  pressureRead?: boolean
  duel?: import('./duel').DuelProfile
  sequence?: string[]
  outcome?: KeyMomentOutcome
}

