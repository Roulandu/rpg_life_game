import { controlWindow, overall, sequenceView, touchTarget, type KeyMoment, type WorldState } from '../src/domain'
import { advanceLiveMatch, careerOffers, playDay, resolveKeyMoment } from '../src/engine'
import { createRng } from '../src/lib'
import { generateWorld } from '../src/world'
import { TEST_NOW, testOptions } from '../tests/fixtures/career'

const seeds = [1, 2, 3, 4, 5, 6, 7, 42, 68, 2026]
const positions = ['GK', 'CB', 'CM', 'ST'] as const
const modes = ['auto', 'regular', 'skilled'] as const
type Mode = typeof modes[number]
type Random = ReturnType<typeof createRng>

function choose(m: KeyMoment, rng: Random, mode: Mode) {
  const view = sequenceView(m)
  if (!view?.options.length || !m.duel?.field) return m.defaultOptionId
  const { id } = view.options[rng.int(0, view.options.length - 1)]
  const { x, y } = touchTarget(m, id)
  const { power, timing, curve } = controlWindow(m, id)
  const aim = [x, y, power, timing, curve].map((v, index) => {
    const spread = mode === 'skilled' ? 2 : index < 2 ? 14 : 18
    return Math.max(0, Math.min(100, v + rng.int(-spread, spread)))
  })
  return id + '@' + aim.join(',') + (view.charged ? '!' : '')
}

function control(w: WorldState, rng: Random, mode: Mode) {
  let awakenings = 0
  for (let count = 0; count < 100; count++) {
    const report = advanceLiveMatch(w)
    const m = report?.keyMoments?.find(k => !k.outcome)
    if (!m) return
    const id = choose(m, rng, mode)
    if (id.endsWith('!') && ++awakenings > 1) throw Error('同场重复觉醒 ' + report?.fixtureId)
    if (!resolveKeyMoment(w, m.id, id)) throw Error('操作被拒绝 ' + id)
  }
  throw Error('比赛未能结束')
}

function simulateSeason(w: WorldState, mode: Mode) {
  const season = w.season
  const p = w.players[w.playerId]
  const rng = createRng(w.seed, 'input', season, p.position)
  let injuries = 0
  const offers = new Set<string>()
  for (let i = 0; w.season === season && !w.retired; i++) {
    if (i > 300) throw Error('赛季未能结束')
    const hurt = !!p.injury
    if (w.day === 1) for (const offer of careerOffers(w)) offers.add(offer.clubId)
    w.weekPlan = { ...w.weekPlan, training: p.fitness < 60 ? 'recovery' : 'technical' }
    if (playDay(w, { autoResolve: mode === 'auto' }).live) {
      control(w, rng, mode)
      playDay(w, { autoResolve: true })
    }
    if (!hurt && p.injury) injuries++
  }
  const games = w.office?.chronicle?.games.filter(g => g.season === season && g.minutes > 0) ?? []
  if (games.length !== new Set(games.map(g => g.fixture)).size) throw Error('重复比赛')
  return { score: overall(p), apps: games.length, ratingSum: games.reduce((n, g) => n + g.rating, 0),
    injuries, offers: offers.size, awards: w.seasonSummaries.find(row => row.season === season)?.awards.length ?? 0,
    moves: p.moves?.filter(m => m.level > 0).length ?? 0, retired: !!w.retired, capped: Object.values(p.attributes).filter(v => v >= 96).length }
}

const cores = ['speedster', 'engine', 'finisher', 'wall'] as const
const styles = process.argv.includes('--styles')

function matrix(seed: number) {
  for (const position of positions) {
    const cases = styles
      ? cores.map(archetype => ({ archetype, mode: 'regular' as const }))
      : modes.map(mode => ({ archetype: 'technician' as const, mode }))
    for (const { mode, archetype } of cases) {
      const w = generateWorld(testOptions({ seed, position, archetype }), TEST_NOW)
      const start = overall(w.players[w.playerId])
      const years = Array.from({ length: 5 }, () => simulateSeason(w, mode))
      console.log(JSON.stringify({ seed, position, mode, archetype, start, years }))
    }
  }
}

const filter = process.argv.slice(2).find(arg => arg !== '--styles')
if (filter && !seeds.includes(Number(filter))) throw Error('未知种子')
for (const seed of filter ? [Number(filter)] : seeds) matrix(seed)
