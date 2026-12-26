import { z } from 'zod'

export const officeSchema = z.object({
  sequence: z.number().int().nonnegative(),
  signed: z.string().optional(),
  market: z.array(z.string()).max(40).optional(),
  precontract: z.object({
    clubId: z.string(), wage: z.number().int().positive(), promise: z.string(),
  }).optional(),
  counter: z.record(z.string(), z.number().int().min(0).max(2)),
  refused: z.array(z.string()),
  loan: z.object({ parent: z.string(), until: z.number().int() }).optional(),
  promise: z.string().optional(),
  socialWeek: z.string().optional(),
  memories: z.array(z.object({ person: z.string(), text: z.string(), season: z.number(), week: z.number() })),
  carValue: z.number().int().nonnegative(),
  sponsor: z.object({
    name: z.string(), weekly: z.number().int().positive(), due: z.number().int(), misses: z.number().int(),
    fulfilled: z.boolean(),
  }).optional(),
})

export type CareerOffice = z.infer<typeof officeSchema>

export function newOffice(): CareerOffice {
  return { market: [], sequence: 0, counter: {}, refused: [], memories: [], carValue: 0 }
}

export type CareerAction =
  | { type: 'accept' | 'negotiate' | 'decline' | 'visit' | 'interview'; id: string }
  | { type: 'abroad' | 'retain'; id: string }
  | { type: 'charity' | 'camp' }
  | { type: 'recall' | 'renew' | 'sponsor' | 'shoot' | 'buyCar' | 'sellCar' }

export const CAR_COST = 1200000
export const CAR_UPKEEP = 3500

export function windowEnd(week: number): number {
  if (week <= 4) return 4
  return week >= 19 && week <= 22 ? 22 : 0
}
