import { clubSchema, playerSchema } from './roster'
import { validHeritage } from '../heritage'
import { validFarewells } from '../farewell'
import { validWall } from '../legendWall'
import { validFoundation } from '../foundation'
import { validSignature } from '../signature'
import { validFame } from '../fame'
import { validFamily } from '../family'
import { validRetraining } from '../retraining'
import { validChallenge } from '../challenge'
import { validCups } from '../worldCupIntegrity'
import { validGoldenHistory } from '../goldenBall'
import { validMatchBalls } from '../matchBalls'
import { validSouvenirs } from '../souvenirs'
import { validMuseum } from '../museum'
import { validCelebrations } from '../celebration'
import { validNicknames } from '../nicknames'
import { validShirts } from '../shirts'
import { validCaptaincy } from '../captaincy'
import { validCoaching } from '../coaching'
import { validScouting } from '../scouting'
import { validPartners } from '../partnership'
import { validRival } from '../rival'
import { validSequences } from './sequenceIntegrity'
import { validTeam } from '../staffTerms'
import { validPeople } from '../contactMemory'
import { archiveSchema, validArchives } from './leagueArchive'
import { validInvestments } from '../finance'
import { personalAssetsSchema } from '../personalAssets'
import { flowSchema, pendingSchema, validStatements } from '../cashFlow'
import { validLoan } from '../loan'
import { uniqueMatchDays } from '../competition'
import { validInternational, validPyramid } from './internationalIntegrity'
import { internationalSchema } from '../international'
import { officeSchema, promisedMinutes } from '../office'
import { z } from 'zod'
import type { WorldState } from '../types'
import { CURRENT_SAVE_VERSION } from '../version'

export { CURRENT_SAVE_VERSION }
export const SAVE_FORMAT = 'pitch-life-save'

const leagueSchema = z
  .object({
    id: z.string().min(1),
    nameZh: z.string(),
    countryCode: z.string(),
    tier: z.number().int(),
    clubIds: z.array(z.string()),
    promotionSlots: z.number(),
    relegationSlots: z.number(),
  })
  .passthrough()

const fixtureSchema = z
  .object({
    id: z.string().min(1),
    competitionId: z.string(),
    neutral: z.boolean().optional(),
    decider: z.object({
      winnerId: z.string(),
      extra: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]).optional(),
      penalties: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]).optional(),
    }).optional(),
    season: z.number().int(),
    week: z.number().int(),
    day: z.number().int().min(1).max(7).optional(),
    homeId: z.string(),
    awayId: z.string(),
    status: z.enum(['scheduled', 'live', 'played']),
  })
  .passthrough()

export const worldSchema = z
  .object({
    version: z.number().int().nonnegative(),
    seed: z.number().int(),
    engineVersion: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
    playerId: z.string().min(1),
    clubId: z.string().min(1),
    retiredPlayers: z.record(z.string(), z.object({
      name: z.string(), clubId: z.string(), season: z.number().int(),
      history: z.array(z.unknown()), finalGoals: z.number().int().nonnegative(),
    })).optional(),
    players: z.record(z.string(), playerSchema),
    clubs: z.record(z.string(), clubSchema),
    leagues: z.record(z.string(), leagueSchema),
    fixtures: z.record(z.string(), fixtureSchema),
    relationships: z.record(z.string(), z.object({ id: z.string(), role: z.string() }).passthrough()),
    events: z.record(z.string(), z.object({ id: z.string(), status: z.string() }).passthrough()),
    // v7 之前没有事件冷却记忆：旧档缺字段时放行，由迁移补成空表。
    eventMemory: z.record(z.string(), z.number()).optional(),
    // v13 之前没有 once 模板的独立记忆：旧档缺字段时放行，由迁移从现存事件回填。
    eventOnceUsed: z.array(z.string()).optional(),
    finance: z
      .object({
        balance: z.number(),
        pendingSplit: pendingSchema.optional(),
        statements: z.array(z.object({
          details: flowSchema.optional(),
          season: z.number().int(), year: z.number().int(), month: z.number().int().min(1).max(12),
          income: z.number().nonnegative(), expense: z.number().nonnegative(), tax: z.number().nonnegative(),
        })).optional(),
        pendingTax: z.number().nonnegative().optional(),
        debt: z.number().nonnegative().optional(),
        weeklyWage: z.number(),
        weeklyExpenses: z.number(),
        // v10 之前没有日粒度累计与投资账本：旧档缺字段时放行，由迁移补成零待入账与空账本。
        pendingIncome: z.number().optional(),
        pendingExpenses: z.number().optional(),
        investmentSequence: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER - 1).optional(),
        investments: z.array(z.unknown()).optional(),
        ledger: z.array(z.unknown()),
        assets: z.array(z.string()),
        personalAssets: personalAssetsSchema.optional(),
        sponsorships: z.array(z.unknown()),
      })
      .passthrough(),
    // v11 之前没有个人团队：旧档缺字段时放行，由 v12 迁移补成空名册。
    staff: z
      .array(z.object({ id: z.string(), role: z.string() }).passthrough())
      .optional(),
    news: z.array(z.unknown()),
    season: z.number().int().positive(),
    week: z.number().int().positive(),
    // v5 之前没有日时钟：校验要放行旧结构，缺失字段由迁移补齐，不能在这里卡住导入。
    day: z.number().int().min(1).max(7).optional(),
    office: officeSchema.optional(),
    departed: archiveSchema(playerSchema).optional(),
    loanHome: z.object({
      players: z.record(z.string(), playerSchema),
      clubs: z.record(z.string(), clubSchema),
      leagues: z.record(z.string(), leagueSchema),
    }).optional(),
    international: internationalSchema.optional(),
    cupStartSeason: z.number().int().positive().optional(),
    totalWeeks: z.number().int().positive(),
    weekPlan: z
      .object({ training: z.string().min(1), extra: z.string().min(1) })
      .passthrough()
      .optional(),
    pendingDayPlan: z
      .union([
        z.null(),
        z
          .object({
            training: z.string().min(1),
            extra: z.string().min(1),
            fixtureId: z.string().nullable(),
          })
          .passthrough(),
      ])
      .optional(),
    lastMatch: z.unknown().nullable(),
    seasonSummaries: z.array(z.unknown()),
    settings: z
      .object({
        provider: z.enum(['openai', 'anthropic', 'custom']),
        model: z.string(),
        narrativeDensity: z.enum(['off', 'lean', 'standard', 'rich']),
        aiMode: z.enum(['template', 'llm']),
      })
      .passthrough(),
  })
  .passthrough()
  .refine(w => w.version < 36 || Boolean(w.office?.stories), { message: '缺少职业中心场外日程' })
  .refine(w => w.version < 33 || validStatements(w.finance.statements ?? []), { message: '报表分类不平或月份重复' })
  .refine(w => w.version < 32 || w.finance.personalAssets !== undefined, { message: '缺少生活资产' })
  .refine(w => w.version < 31 || validInvestments(
    w.finance.investments, w.season, w.totalWeeks, w.finance.investmentSequence,
  ), { message: '持仓编号、开仓日期或金额无效' })
  .refine(w => w.version < 14 || w.retiredPlayers !== undefined, { message: '存档缺少退役名册' })
  .refine(w => w.version < 15 || (w.finance.balance >= 0 && w.finance.debt !== undefined), {
    message: '现金或欠款无效',
  })
  .refine(w => w.version < 16 || w.cupStartSeason !== undefined, { message: '存档缺少杯赛开赛年份' })
  .refine(w => w.version < 19 || w.finance.statements !== undefined, { message: '缺少账单' })
  .refine(w => w.version < 18 || w.international !== undefined, { message: '缺少国际比赛记录' })
  .refine(w => w.version < 17 || w.office !== undefined, { message: '存档缺少职业记录' })
  .refine(w => w.version < 34 || Boolean(w.office?.publicity), { message: '缺少社交动态' })
  .refine(w => w.version < 61 || validHeritage(w as unknown as WorldState), { message: '传承档案与退役记录不符' })
  .refine(w => w.version < 60 || validFarewells(w as unknown as WorldState), { message: '告别赛名单或进度无效' })
  .refine(w => w.version < 59 || validWall(w as unknown as WorldState), { message: '传奇荣誉或号码封存无效' })
  .refine(w => w.version < 58 || validFoundation(w as unknown as WorldState), { message: '公益投入或青训学籍无效' })
  .refine(w => w.version < 57 || validSignature(w as unknown as WorldState), { message: '招牌绝技或传授记录无效' })
  .refine(w => w.version < 56 || validFame(w as unknown as WorldState), { message: '公众形象或商业期限无效' })
  .refine(w => w.version < 55 || validFamily(w as unknown as WorldState), { message: '家庭身份、年龄或时间记录无效' })
  .refine(w => w.version < 54 || validRetraining(w as unknown as WorldState), { message: '位置适应、试踢或转型记录无效' })
  .refine(w => w.version < 53 || validChallenge(w as unknown as WorldState), { message: '挑战剧本或结算时间无效' })
  .refine(w => w.version < 52 || validCups(w as unknown as WorldState), { message: '世界大赛赛程、排名或比分无效' })
  .refine(w => w.version < 51 || validGoldenHistory(w as unknown as WorldState), { message: '历届金球奖排名或年份无效' })
  .refine(w => w.version < 50 || validMatchBalls(w as unknown as WorldState), { message: '纪念用球与进球记录不符' })
  .refine(w => w.version < 49 || validSouvenirs(w as unknown as WorldState), { message: '交换球衣记录无效' })
  .refine(w => w.version < 48 || validMuseum(w as unknown as WorldState), { message: '重温的荣誉不存在或时间无效' })
  .refine(w => w.version < 47 || validCelebrations(w as unknown as WorldState), { message: '进球庆祝与比赛记录不符' })
  .refine(w => w.version < 46 || validNicknames(w as unknown as WorldState), { message: '球迷外号与比赛来历不符' })
  .refine(w => w.version < 45 || validShirts(w as unknown as WorldState), { message: '球衣号码与本队名册不符' })
  .refine(w => w.version < 44 || validCaptaincy(w as unknown as WorldState), { message: '队长履历或袖标交接无效' })
  .refine(w => w.version < 43 || validCoaching(w as unknown as WorldState), { message: '教练身份或转型记录无效' })
  .refine(w => w.version < 42 || validScouting(w as unknown as WorldState), { message: '球探记录或防守策略无效' })
  .refine(w => w.version < 41 || validPartners(w as unknown as WorldState), { message: '搭档或专属配合无效' })
  .refine(w => w.version < 40 || validRival(w as unknown as WorldState), { message: '宿敌身份或生涯记录无效' })
  .refine(w => w.version < 39 || !!w.office?.behavior, { message: '缺少行为特质记录' })
  .refine(w => w.version < 38 || validSequences((w as unknown as WorldState).lastMatch), { message: '连续攻防记录无效' })
  .refine(w => w.version < 37 || validTeam(w as unknown as WorldState), { message: '个人团队或洽谈期限无效' })
  .refine(w => w.version < 35 || validPeople(w as unknown as WorldState), { message: '人物身份、关系或记忆无效' })
  .refine(w => w.version < 23 || w.office?.connections !== undefined, { message: '缺少人物记忆' })
  .refine(w => w.version < 22 || w.international?.pyramid !== undefined, { message: '缺少海外联赛记录' })
  .refine(w => w.version < 21 || w.international?.recent !== undefined, { message: '缺少国际赛事战报' })
  .refine(w => !w.office?.playingTime ||
    (w.office.playingTime.clubId === w.clubId && promisedMinutes(w.office.promise) > 0), {
    message: '出场承诺的俱乐部或定位无效',
  })
  .refine(w => w.version < 24 || uniqueMatchDays((w as unknown as WorldState).fixtures), { message: '球队同日重复比赛' })
  .refine(w => validInternational(w as unknown as WorldState), { message: '国际比赛现场无效' })
  .refine(w => validPyramid(w as unknown as WorldState), { message: '海外联赛成员无效' })
  .refine(w => validArchives(w as unknown as WorldState), { message: '背景联赛名单无效' })
  .refine(w => w.version < 28 || w.office?.transfers !== undefined, { message: '缺少转会记录' })
  .refine(w => w.version < 20 || w.office?.market !== undefined, { message: '缺少免签记录' })
  .refine(w => {
    const deal = w.office?.precontract
    if (!deal) return true
    return !w.office?.loan && deal.clubId !== w.clubId && Object.hasOwn(w.clubs, deal.clubId) &&
      w.players[w.playerId]?.contract.endSeason === w.season && w.week > w.totalWeeks - 4
  }, { message: '免签预合同无效' })
  .refine(w => validLoan(w as unknown as WorldState), {
    message: '租借母队无效',
  })
  .refine((world) => Boolean(world.players[world.playerId]), {
    message: '存档缺少玩家数据',
  })
  .refine((world) => Boolean(world.clubs[world.clubId]), {
    message: '存档缺少当前俱乐部数据',
  })
  .refine((world) => world.week <= world.totalWeeks, {
    message: '存档周次超出赛季范围',
  })

export const saveEnvelopeSchema = z.object({
  format: z.literal(SAVE_FORMAT),
  saveVersion: z.number().int().positive(),
  engineVersion: z.string(),
  exportedAt: z.string(),
  checksum: z.string(),
  saveId: z.string().min(1).optional(),
  world: worldSchema,
})

export interface SaveEnvelope {
  format: typeof SAVE_FORMAT
  saveVersion: number
  engineVersion: string
  exportedAt: string
  checksum: string
  /** 导出时这份生涯在本机的存档 id；旧文件没有它，导入时只能新建。 */
  saveId?: string
  world: WorldState
}

export function assertWorld(value: unknown): WorldState {
  return worldSchema.parse(value) as unknown as WorldState
}
