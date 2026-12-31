import { pitchSchema, type ControlMode, type Route } from './pitchStory'
import { primeSchema, type PrimeRoute } from './prime'
import { gameRecord } from './chronicle'
import { growthSchema } from './mastery'
import { z } from 'zod'
import { heritageSchema } from './heritage'
import { farewellSchema } from './farewell'
import { wallSchema } from './legendWall'
import { signatureSchema } from './signature'
import { retrainingSchema } from './retraining'
import { challengeSchema } from './challenge'
import { cupsSchema } from './worldCup'
import { goldenHistory } from './goldenBall'
import { matchBallsSchema } from './matchBalls'
import { souvenirsSchema } from './souvenirs'
import { museumSchema } from './museum'
import { celebrationSchema, type CelebrationStyle } from './celebration'
import { nicknameSchema } from './nicknames'
import { shirtSchema } from './shirts'
import { captaincySchema } from './captaincy'
import { coachingSchema } from './coaching'
import { scoutingSchema } from './scouting'
import { duoSchema } from './partnership'
import { rivalSchema } from './rival'
import { behaviorSchema, newBehavior } from './behavior'
import { storySchema } from './afterHours'
import { contactSchema } from './contactMemory'

export const PROMISE_GAMES = 6

export function promisedMinutes(role?: string) {
  if (role === '主力竞争') return 270
  return role === '轮换培养' ? 90 : 0
}

const playingTime = z.object({
  clubId: z.string().min(1),
  games: z.number().int().min(0).max(PROMISE_GAMES),
  minutes: z.number().int().nonnegative(),
}).refine(p => p.minutes <= p.games * 90)

const money = z.number().int().nonnegative()
const identity = z.string().min(1).max(200)
const transfer = z.object({
  thread: identity, fromId: identity, toId: identity, from: identity, to: identity,
  season: z.number().int().positive(), week: z.number().int().min(1).max(38), day: z.number().int().min(1).max(7),
  kind: z.enum(['加薪', '拒绝', '撤回', '签约', '租借', '归队', '续约', '预签', '免签报到', '取消预签']),
  previous: money.positive().optional(), wage: money.positive(), fee: money, bonus: money, commission: money,
}).refine(t => t.commission === Math.round(t.bonus * 0.05))
  .refine(t => t.kind === '加薪' ? t.previous !== undefined && t.previous < t.wage : t.previous === undefined)
  .refine(t => t.kind === '签约' || (t.fee === 0 && (t.kind === '免签报到' || t.bonus === 0)))

const post = z.object({
  id: identity, season: z.number().int().positive(), week: z.number().int().min(1).max(38),
  day: z.number().int().min(1).max(7), text: z.string().min(1).max(640), feedback: identity,
  caption: z.string().min(1).max(24).optional(),
})

export const officeSchema = z.object({
  publicity: z.object({
    interest: z.number().int().min(-10).max(10),
    posts: z.array(post).max(12).refine(rows => new Set(rows.map(row => row.id)).size === rows.length),
  }).optional(),
  transfers: z.array(transfer).max(280).optional(),
  sequence: z.number().int().nonnegative(),
  signed: z.string().optional(),
  market: z.array(z.string()).max(40).optional(),
  precontract: z.object({
    clubId: z.string(), wage: z.number().int().positive(), promise: z.string(),
  }).optional(),
  counter: z.record(z.string(), z.number().int().min(0).max(2)),
  refused: z.array(z.string()),
  loan: z.object({
    parent: z.string(), until: z.number().int(),
    days: z.number().int().nonnegative().optional(),
    parentPaid: z.number().int().nonnegative().optional(),
    hostPaid: z.number().int().nonnegative().optional(),
  }).optional(),
  promise: z.string().optional(),
  playingTime: playingTime.optional(),
  socialWeek: z.string().optional(),
  connections: z.record(z.string(), contactSchema).optional(),
  behavior: behaviorSchema.optional(),
  rival: rivalSchema.optional(),
  heritage: heritageSchema.optional(),
  pitch: pitchSchema.optional(),
  prime: primeSchema.optional(),
  farewells: farewellSchema.optional(),
  wall: wallSchema.optional(),
  signature: signatureSchema.optional(),
  retraining: retrainingSchema.optional(),
  challenges: challengeSchema.optional(),
  worldCups: cupsSchema.optional(),
  goldenBalls: goldenHistory.optional(),
  matchBalls: matchBallsSchema.optional(),
  souvenirs: souvenirsSchema.optional(),
  museum: museumSchema.optional(),
  chronicle: z.object({ games: z.array(gameRecord).max(4096), partial: z.boolean().optional() }).strict().optional(),
  celebrations: celebrationSchema.optional(),
  nicknames: nicknameSchema.optional(),
  shirts: shirtSchema.optional(),
  captaincy: captaincySchema.optional(),
  coaching: coachingSchema.optional(),
  scouting: scoutingSchema.optional(),
  duo: duoSchema.optional(),
  staffCooldown: z.record(z.string(), z.number().int().positive()).optional(),
  stories: storySchema.optional(),
  memoryClock: z.object({ weeks: z.number().int().min(0).max(3), last: z.number().int().optional() }).optional(),
  statement: z.object({ bold: z.boolean(), provocative: z.literal(true).optional(), club: z.string(), expires: z.number().int() })
    .refine(s => !s.bold || !s.provocative).optional(),
  press: z.object({
    fixture: z.string(), text: z.string(), fan: z.string(), room: z.string(), response: z.string().optional(),
  }).optional(),
  memories: z.array(z.object({ person: z.string(), text: z.string(), season: z.number(), week: z.number() })),
  growth: growthSchema.optional(),
  gift: z.enum(['burst', 'vision', 'ice', 'shield', 'late']).optional(),
  legacyPath: z.enum(['home', 'mentor']).optional(),
})

export type CareerOffice = z.infer<typeof officeSchema>

export function newOffice(): CareerOffice {
  return {
    pitch: { mode: 'assist', memories: [] },
    heritage: { ancestors: [] }, prime: [],
    farewells: [], wall: [], signature: {},
    retraining: { known: [], trials: [], changes: [] },
    challenges: {}, worldCups: [], goldenBalls: [], matchBalls: [], souvenirs: { shirts: [] }, museum: {}, celebrations: { passion: 0, quiet: 0, partner: 0, respect: 0 }, nicknames: [], captaincy: { apps: 0, games: 0, minutes: 0 }, coaching: { plans: [], changes: [] }, scouting: [], duo: { pairs: [] }, behavior: newBehavior(), staffCooldown: {}, stories: { queue: [], started: {} }, memoryClock: { weeks: 0 }, publicity: { interest: 0, posts: [] }, connections: {}, market: [], transfers: [], sequence: 0, counter: {}, refused: [], memories: [],
  }
}

export type CareerAction =
  | { type: 'earnMinutes'; match: string; reads: number[] }
  | { type: 'nextPlay'; match: string; route: Route }
  | { type: 'gamePlan'; route: Route }
  | { type: 'controlMode'; mode: ControlMode }
  | { type: 'farewell'; host: string; guests: string[] }
  | { type: 'exhibition'; host: string; step: number; id: import('./farewell').FarewellChoice }
  | { type: 'legend'; id: import('./legendWall').Ceremony }
  | { type: 'designSignature'; name: string; first: string; second: string }
  | { type: 'prime'; route: PrimeRoute }
  | { type: 'studyLegacy' }
  | { type: 'teachSignature'; id: string }
  | { type: 'learnPosition' | 'switchPosition'; position: import('./types').Position }
  | { type: 'cancelPosition' | 'trialPosition' | 'confirmPosition' }
  | { type: 'swapShirt'; game: string; id: string }
  | { type: 'remember'; id: string }
  | { type: 'celebrate'; fixture: string; index: number; style: CelebrationStyle }
  | { type: 'shirt'; number: number; holder?: string }
  | { type: 'captain'; id: 'apply' | 'rally' | 'discipline' }
  | { type: 'handOver'; id: string }
  | { type: 'coachPlan'; id: string }
  | { type: 'partner'; id: string }
  | { type: 'rivalChallenge' }
  | { type: 'rivalReply'; reply: 'rematch' | 'peace' | 'decline' }
  | { type: 'accept' | 'negotiate' | 'decline' | 'visit' | 'listen' | 'interview'; id: string }
  | { type: 'negotiateAbroad' | 'abroad' | 'retain' | 'debrief'; id: string }
  | { type: 'staffTalk' | 'staffSession' | 'renewStaff'; id: string }
  | { type: 'camp' }
  | { type: 'legacyPath'; id: 'home' | 'mentor' }
  | { type: 'recall' | 'renew' | 'sponsor' }


export function windowEnd(week: number): number {
  if (!Number.isInteger(week) || week < 1) return 0
  if (week <= 4) return 4
  return week >= 19 && week <= 22 ? 22 : 0
}

/** 每个常规窗口两轮，周日当天仍可签约。窗外预签由合同到期日决定。 */
export function offerDeadline(week: number) {
  const end = windowEnd(week)
  return week <= end - 2 && end ? end - 2 : end
}

export function offerId(base: string, week: number) {
  const end = windowEnd(week)
  return end && offerDeadline(week) === end ? base + ':late' : base
}

export const brands = [
  { name: '本地品牌 · 球场边', weekly: 9000 },
  { name: '全国品牌 · 驰风', weekly: 35000 },
  { name: '国际品牌 · 极昼', weekly: 80000 },
] as const
