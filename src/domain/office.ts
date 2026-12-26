import { z } from 'zod'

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

export const officeSchema = z.object({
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
  connections: z.record(z.string(), z.object({
    name: z.string(), entries: z.array(z.string()).max(6), due: z.number().int().nonnegative().optional(),
  })).optional(),
  statement: z.object({ bold: z.boolean(), club: z.string(), expires: z.number().int() }).optional(),
  press: z.object({
    fixture: z.string(), text: z.string(), fan: z.string(), room: z.string(), response: z.string().optional(),
  }).optional(),
  memories: z.array(z.object({ person: z.string(), text: z.string(), season: z.number(), week: z.number() })),
  carValue: z.number().int().nonnegative(),
  sponsor: z.object({
    name: z.string(), weekly: z.number().int().positive(), due: z.number().int(), misses: z.number().int(),
    fulfilled: z.boolean(),
  }).optional(),
})

export type CareerOffice = z.infer<typeof officeSchema>

export function newOffice(): CareerOffice {
  return { connections: {}, market: [], sequence: 0, counter: {}, refused: [], memories: [], carValue: 0 }
}

export type CareerAction =
  | { type: 'accept' | 'negotiate' | 'decline' | 'visit' | 'interview'; id: string }
  | { type: 'negotiateAbroad' | 'abroad' | 'retain' | 'debrief'; id: string }
  | { type: 'charity' | 'camp' }
  | { type: 'recall' | 'renew' | 'sponsor' | 'shoot' | 'buyCar' | 'sellCar' }

export const CAR_COST = 1200000
export const CAR_UPKEEP = 3500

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
