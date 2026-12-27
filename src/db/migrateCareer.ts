import { recoverFoundation, initialShirts, chooseRival, newBehavior, openSequences } from '../domain'
import { migrateContacts } from './migrateContacts'
import { migrateCashFlow, migrateAssets, migrateHoldings } from './migrateFinance'
import type { MigrationStep } from './migrateSteps'

export const careerSteps: MigrationStep[] = [
  { from: 31, run: migrateHoldings },
  { from: 32, run: migrateAssets },
  { from: 33, run: migrateCashFlow },
  { from: 34, run: w => { if (w.office) w.office.publicity = { interest: 0, posts: [] } } },
  { from: 35, run: migrateContacts },
  { from: 36, run: w => { if (w.office) w.office.stories = { queue: [], started: {} } } },
  { from: 37, run: w => { if (w.office) w.office.staffCooldown = {} } },
  { from: 38, run: w => openSequences(w.lastMatch) },
  { from: 39, run: w => { if (w.office) w.office.behavior = newBehavior() } },
  { from: 40, run: w => {
    if (w.office) w.office.rival ??= chooseRival(w.players[w.playerId], w.clubs, w.players, w.season, w.fixtures)
  } },
  { from: 41, run: w => { if (w.office) w.office.duo ??= { pairs: [] } } },
  { from: 42, run: w => { if (w.office) w.office.scouting ??= [] } },
  { from: 43, run: w => { if (w.office) w.office.coaching ??= { plans: [], changes: [] } } },
  { from: 44, run: w => { if (w.office) w.office.captaincy ??= { apps: 0, games: 0, minutes: 0 } } },
  { from: 45, run: w => { if (w.office) w.office.shirts ??= initialShirts(w.clubs[w.clubId]) } },
  { from: 46, run: w => { if (w.office) w.office.nicknames ??= [] } },
  { from: 47, run: w => { if (w.office) w.office.celebrations ??= { passion: 0, quiet: 0, partner: 0, respect: 0 } } },
  { from: 48, run: w => { if (w.office) w.office.museum ??= {} } },
  { from: 49, run: w => {
    if (!w.office) return
    const s = w.office.souvenirs ??= { shirts: [] }
    const m = w.lastMatch
    if (m && !m.lineups && s.offer?.game.fixture === m.fixtureId) delete s.offer
  } },
  { from: 50, run: w => { if (w.office) w.office.matchBalls ??= [] } },
  { from: 51, run: w => { if (w.office) w.office.goldenBalls ??= [] } },
  { from: 52, run: w => { if (w.office) w.office.worldCups ??= [] } },
  { from: 53, run: w => { if (w.office) w.office.challenges ??= {} } },
  { from: 54, run: w => { if (w.office) w.office.retraining ??= { known: [], trials: [], changes: [] } } },
  { from: 55, run: w => { if (w.office) w.office.family ??= { romance: false, visits: 0, children: [], memories: [] } } },
  { from: 56, run: w => { if (w.office) w.office.fame ??= { exposure: 0, privacy: 100, done: 0, missed: 0, history: [] } } },
  { from: 57, run: w => { if (w.office) w.office.signature ??= {} } },
  { from: 58, run: w => { if (w.office) w.office.foundation ??= recoverFoundation(w) } },
  { from: 59, run: w => { if (w.office) w.office.wall ??= [] } },
  { from: 60, run: w => { if (w.office) w.office.farewells ??= [] } },
  { from: 61, run: w => { if (w.office) w.office.heritage ??= { ancestors: [] } } },
]
