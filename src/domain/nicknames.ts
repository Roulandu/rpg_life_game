import { z } from 'zod'
import type { WorldState } from './types'

export const nicknameTitles = {
  hat: '帽子魔术师', late: '读秒先生', provider: '助攻大师', sub: '板凳奇兵',
  brace: '双响炮', allround: '传射高手', keeper: '门神', wall: '后防铁闸',
}
const text = z.string().min(1).max(200)
const count = z.number().int().min(0).max(120)
const minute = z.number().int().min(1).max(90)
const fact = z.object({
  fixture: text, season: z.number().int().positive(), week: z.number().int().min(1).max(38),
  teamId: text, otherId: text, team: text, opponent: text, scored: count, conceded: count,
  goals: z.array(minute).max(120), assists: z.array(minute).max(120), winner: minute.optional(),
  started: z.boolean(), minutes: minute, line: z.enum(['GK', 'DEF', 'MID', 'FWD']),
  rating: z.number().min(0).max(10),
}).strict().refine(f => f.teamId !== f.otherId && f.goals.length + f.assists.length <= f.scored)
  .refine(f => !f.winner || (f.winner >= 85 && f.goals.at(-1) === f.winner && f.scored === f.conceded + 1))

export type NickFact = z.infer<typeof fact>
type Key = keyof typeof nicknameTitles

export function nicknameFor(f: NickFact): Key | undefined {
  if (f.goals.length >= 3) return 'hat'
  if (f.winner) return 'late'
  if (f.assists.length >= 2) return 'provider'
  if (!f.started && f.goals.length) return 'sub'
  if (f.goals.length === 2) return 'brace'
  if (f.goals.length && f.assists.length) return 'allround'
  return defensiveName(f)
}

function defensiveName(f: NickFact): Key | undefined {
  if (f.conceded || f.minutes < 75 || f.rating < 7) return
  if (f.line === 'GK') return 'keeper'
  if (f.line === 'DEF') return 'wall'
}

const row = z.object({
  key: z.enum(Object.keys(nicknameTitles) as Key[]), count: z.number().int().min(1).max(10000),
  first: fact, latest: fact,
}).strict().refine(r => nicknameFor(r.first) === r.key && nicknameFor(r.latest) === r.key)
  .refine(r => r.count === 1 ? JSON.stringify(r.first) === JSON.stringify(r.latest) :
    (r.first.fixture !== r.latest.fixture || r.first.season !== r.latest.season) && stamp(r.first) <= stamp(r.latest))

function stamp(f: Pick<NickFact, 'season' | 'week'>) {
  return f.season * 100 + f.week
}

export const nicknameSchema = z.array(row).max(Object.keys(nicknameTitles).length)
  .refine(rows => new Set(rows.map(r => r.key)).size === rows.length)

export function validNicknames(w: WorldState) {
  const rows = w.office?.nicknames
  if (!rows) return false
  const seen = new Set<string>()
  let time = stamp(w)
  for (const r of rows) {
    if (stamp(r.latest) > time) return false
    time = stamp(r.latest)
    for (const f of r.count === 1 ? [r.first] : [r.first, r.latest]) {
      const id = f.season + ':' + f.fixture
      if (seen.has(id)) return false
      seen.add(id)
    }
  }
  return true
}
