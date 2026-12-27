import {
  ARCHETYPE_LABELS, CURRENT_SAVE_VERSION, DEFAULT_WEEK_PLAN, NATIONALITIES, POSITION_LABELS,
  assertWorld, chooseRival, computeClubStrength, displayName, inheritHistory, initialShirts, newFoundation, newOffice,
  type Club, type Player, type Successor, type WorldState,
} from '../domain'
import { createRng, seededId } from '../lib'
import { ENGINE_VERSION } from './constants'
import { createFinance, createRelationships, createSettings, initialNews } from './initialState'
import { makeUserPlayer } from './playerFactory'

function checkRetirement(w: WorldState) {
  if (!w.retired || w.week !== 1 || w.pendingDayPlan || w.loanHome || w.lastMatch?.status === 'live') {
    throw new Error('请先完成赛季结算并退役')
  }
}

function checkIdentity(s: Successor) {
  if (!s.name.trim() || s.name.trim().length > 24 || !NATIONALITIES.some(n => n === s.nationality)) {
    throw new Error('请填写 1 至 24 字的姓名并选择国籍')
  }
  if (!Object.hasOwn(POSITION_LABELS, s.position) || !Object.hasOwn(ARCHETYPE_LABELS, s.archetype)) {
    throw new Error('请选择有效的位置和踢法')
  }
}

function checkOptions(w: WorldState, s: Successor) {
  checkRetirement(w)
  checkIdentity(s)
  if (s.origin !== 'trial' && !(s.origin === 'school' && w.office?.foundation?.founder)) {
    throw new Error('前代尚未创办学校，请选择试训')
  }
  const club = w.clubs[s.clubId]
  if (!club || !w.leagues[club.leagueId]?.clubIds.includes(s.clubId)) throw new Error('请选择本国联赛球队')
}

function replacePlayer(w: WorldState, s: Successor, club: Club) {
  const old = w.players[w.playerId]
  const home = w.clubs[old.clubId]
  const seed = createRng(w.seed, 'generation', w.season, old.id).int(1, 2147483646)
  const background = s.origin === 'school' ? 'academy' : 'lowerLeague'
  const { name, position, nationality, archetype, clubId } = s
  const p = makeUserPlayer({ name, position, nationality, archetype, clubId, seed, background, age: 16 }, club, {}, seed)
  p.id = 'player:heir:' + seededId(w.seed, old.id, w.season, s.name.trim(), s.clubId, s.origin)
  if (w.players[p.id] || w.retiredPlayers?.[p.id]) throw new Error('球员身份冲突')
  p.birthYear = w.season - 16
  p.seasonStats.season = w.season
  p.contract.startSeason = w.season
  p.contract.endSeason = w.season + 3
  const archive = w.retiredPlayers ??= {}
  archive[old.id] = {
    name: displayName(old), clubId: old.clubId, season: w.season - 1,
    history: old.history, finalGoals: old.history.at(-1)?.goals ?? 0,
  }
  home.squadIds = home.squadIds.filter(id => id !== old.id)
  delete w.players[old.id]
  w.players[p.id] = p
  club.squadIds.push(p.id)
  for (const team of new Set([home, club])) team.strength = computeClubStrength(team, w.players)
  return p
}

function career(w: WorldState, p: Player, club: Club) {
  const foundation = newFoundation(club.id, club.nameZh)
  const school = w.office?.foundation
  if (school?.founder) {
    foundation.founder = school.founder
    foundation.graduates = school.graduates
  }
  const finance = createFinance(p)
  const news = initialNews(p, club)
  for (const entry of [...finance.ledger, ...news]) entry.season = w.season
  return {
    finance, news, relationships: createRelationships(p, club, w.players, w.seed),
    office: {
      ...newOffice(), foundation, wall: w.office?.wall ?? [],
      coaching: { plans: [], changes: w.office?.coaching?.changes ?? [] },
      shirts: initialShirts(club, w.office?.wall),
      rival: chooseRival(p, w.clubs, w.players, w.season, w.fixtures),
    },
  }
}

/** 只延续世界事实。任何新增的个人字段都需显式决定是否跨代。 */
export function createSuccessor(source: WorldState, spec: Successor, now: string): WorldState {
  checkOptions(source, spec)
  const w = structuredClone(source)
  const heritage = inheritHistory(w, spec.origin)
  const club = w.clubs[spec.clubId]
  const p = replacePlayer(w, spec, club)
  const personal = career(w, p, club)
  personal.office.heritage = heritage
  const next: WorldState = {
    ...personal, playerId: p.id, clubId: club.id, season: w.season, week: 1, day: 1, totalWeeks: w.totalWeeks,
    seed: w.seed, players: w.players, clubs: w.clubs, leagues: w.leagues, fixtures: w.fixtures,
    departed: w.departed, retiredPlayers: w.retiredPlayers, cupStartSeason: w.season,
    international: { start: w.season, matches: [], recent: [], pyramid: w.international?.pyramid ?? {},
      qualified: w.international?.qualified },
    version: CURRENT_SAVE_VERSION, engineVersion: ENGINE_VERSION, createdAt: now, updatedAt: now,
    events: {}, eventMemory: {}, eventOnceUsed: [], staff: [], seasonSummaries: [], retired: false,
    lastMatch: null, pendingDayPlan: null, weekPlan: { ...DEFAULT_WEEK_PLAN }, settings: createSettings(),
  }
  return assertWorld(next)
}
