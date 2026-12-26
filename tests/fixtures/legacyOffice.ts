import { readyWorld } from './matchday'

export function prior36() {
  const w = readyWorld(42)
  w.version = 36
  w.engineVersion = '0.47.0'
  delete w.office!.staffCooldown
  w.staff = [{ role: 'doctor', id: 'doctor', name: 'A', nameZh: '甲', quality: 80,
    weeklyCost: 9000, hiredDay: 1, serviceWeeks: 8, contractWeeks: 4 }]
  return w
}

export function prior35() {
  const w = readyWorld(42)
  w.version = 35
  w.engineVersion = '0.46.0'
  delete w.office!.stories
  w.weekPlan.extra = 'family'
  return w
}

export function prior34() {
  const w = readyWorld(42)
  w.version = 34
  w.engineVersion = '0.45.0'
  delete w.office!.memoryClock
  const agent = Object.values(w.relationships).find(r => r.role === 'agent')!
  w.office!.connections = { [agent.id + ':' + agent.nameZh]: { name: agent.nameZh, entries: ['谈过合同'] } }
  return w
}

export function prior33() {
  const w = readyWorld(42)
  w.version = 33
  w.engineVersion = '0.44.0'
  delete w.office!.publicity
  w.office!.statement = { club: w.clubId, expires: w.season * w.totalWeeks + 2, bold: true }
  return w
}

export function prior32() {
  const w = readyWorld(42)
  w.version = 32
  w.engineVersion = '0.43.0'
  w.finance.statements = [{ season: w.season, year: w.season, month: 8, income: 5000, expense: 3000, tax: 700 }]
  w.finance.pendingIncome = 125.25
  w.finance.pendingExpenses = 75.5
  w.finance.pendingTax = 8
  return w
}

export function prior31() {
  const w = readyWorld(42)
  w.version = 31
  w.engineVersion = '0.41.0'
  delete w.finance.personalAssets
  w.finance.assets.push('一辆跑车', '一套小公寓', '一辆跑车')
  return w
}

export function prior30() {
  const w = readyWorld(42)
  w.version = 30
  w.engineVersion = '0.40.0'
  w.season++
  w.finance.investments = [700000, 400000].map(principal => ({
    id: 'inv:2026:38:7:bond', kind: 'bond', name: '俱乐部债券', openedDay: 266,
    principal, value: principal, termDays: 168, earlyExitFee: 0.02, risk: 0.012, rateBps: 430,
  }))
  return w
}
