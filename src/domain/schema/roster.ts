import { z } from 'zod'

const attributesSchema = z.object({
  pace: z.number(),
  shooting: z.number(),
  passing: z.number(),
  dribbling: z.number(),
  defending: z.number(),
  physical: z.number(),
  mental: z.number(),
  technique: z.number(),
  stamina: z.number(),
  goalkeeping: z.number(),
})

export const playerSchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    /** v6 起必有；v5 及更早存档缺字段，由迁移补齐，所以这里只能是可选。 */
    nameZh: z.string().optional(),
    nationality: z.string(),
    age: z.number().int().min(14).max(60),
    position: z.string(),
    attributes: attributesSchema,
    potential: z.number(),
    fitness: z.number(),
    morale: z.number(),
    clubId: z.string().min(1),
    contract: z
      .object({
        clubId: z.string(),
        wageWeekly: z.number(),
        appearanceBonus: z.number().int().nonnegative().optional(),
        releaseClause: z.number().int().nonnegative().optional(),
        signingBonus: z.number().int().nonnegative().optional(),
        startSeason: z.number().int(),
        endSeason: z.number().int(),
      })
      .passthrough(),
    seasonStats: z
      .object({
        season: z.number().int(),
        appearances: z.number(),
        goals: z.number(),
        assists: z.number(),
      })
      .passthrough(),
    careerStats: z.array(z.unknown()),
    history: z.array(z.unknown()),
    isUser: z.boolean(),
  })
  .passthrough()

export const clubSchema = z
  .object({
    id: z.string().min(1),
    nameZh: z.string(),
    nameEn: z.string(),
    city: z.string(),
    countryCode: z.string(),
    leagueId: z.string().min(1),
    tier: z.number().int(),
    reputation: z.number(),
    squadIds: z.array(z.string()),
    coach: z.object({ name: z.string() }).passthrough(),
    strength: z.object({ overall: z.number() }).passthrough(),
  })
  .passthrough()
