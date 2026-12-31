import { strict as assert } from 'node:assert'
import { exportWorld, importWorld } from '../src/db'
import { ceremonies, overall, signatureMoves, signaturePupils, type WorldState } from '../src/domain'
import { careerAction, careerOffers, playDay } from '../src/engine'
import { createSuccessor, generateWorld } from '../src/world'
import { TEST_NOW, testOptions } from '../tests/fixtures/career'

function day(w: WorldState) {
  const p = w.players[w.playerId]
  w.weekPlan = { ...w.weekPlan, training: p.fitness < 60 ? 'recovery' : 'technical' }
  playDay(w, { autoResolve: true })
}

function mentor(w: WorldState) {
  const ms = signatureMoves(w.players[w.playerId])
  if (ms.length > 1 && !w.office?.signature?.design) {
    careerAction(w, { type: 'designSignature', name: '流星回旋', first: ms[0].id, second: ms[1].id })
  }
  const kid = signaturePupils(w)[0]
  if (kid) careerAction(w, { type: 'teachSignature', id: kid.id })
  if (ceremonies(w).includes('join')) careerAction(w, { type: 'legend', id: 'join' })
}

// 留队样本保持不变。分叉接受非租借报价，重新读档后核对注册俱乐部。
function transfer(w: WorldState) {
  const offer = careerOffers(w).find(o => !o.loan)
  if (!offer) return
  const copy = importWorld(exportWorld(w))
  assert(careerAction(copy, { type: 'accept', id: offer.id }))
  assert.equal(importWorld(exportWorld(copy)).clubId, offer.clubId)
  assert.notEqual(offer.clubId, w.clubId)
  return offer.clubId
}

function career() {
  const w = generateWorld(testOptions({ seed: 68, position: 'CM' }), TEST_NOW)
  const p = w.players[w.playerId]
  const scores: number[] = []
  let destination: string | undefined
  for (let i = 0; i < 7000 && !w.retired; i++) {
    if (w.day === 1) {
      if (w.week === 1) scores.push(overall(p))
      if (p.age >= 21 && w.week === 1) destination ??= transfer(w)
      mentor(w)
    }
    day(w)
  }
  assert(w.retired && p.age >= 30 && scores.some(n => n >= 85))
  assert(destination)
  const parent = importWorld(exportWorld(w))
  for (const id of ['seal', 'stand'] as const) assert(careerAction(parent, { type: 'legend', id }))
  assert(careerAction(parent, { type: 'legacyPath', id: 'mentor' }))
  console.log({ scores, destination, retired: p.age, season: w.season, pupils: w.office?.signature?.design?.students.length })
  return parent
}

function continueWorld(source: WorldState) {
  const before = JSON.parse(exportWorld(source)).checksum
  assert(before)
  const next = createSuccessor(source, { position: 'CM', name: '江川', clubId: source.clubId, origin: 'school',
    nationality: '中国', archetype: 'technician' }, TEST_NOW)
  const q = next.players[next.playerId]
  assert.equal(q.exp, 0)
  assert.equal(q.moves?.length, 0)
  assert.notEqual(next.finance.balance, source.finance.balance)
  const start = overall(q)
  for (let i = 0; i < 800 && !next.office?.growth?.last; i++) day(next)
  assert(next.office?.growth?.last)
  assert(careerAction(next, { type: 'studyLegacy' }))
  assert(importWorld(exportWorld(next)).office?.growth?.last)
  assert.equal(JSON.parse(exportWorld(source)).checksum, before)
  assert(importWorld(exportWorld(source)).retired)
  console.log({ start, age: q.age, season: next.season, week: next.week, debut: next.office.growth.last.fixture })
}

continueWorld(career())
