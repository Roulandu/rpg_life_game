import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { generateWorld } from '../src/world'
import { overall } from '../src/domain'
import { careerAction, careerOffers, playDay, resolveEvent } from '../src/engine'
import { TEST_NOW, testOptions } from '../tests/fixtures/career'

/** 固定样本策略。四组分别留队、夏窗签约、夏窗租借、冬窗签约，首个可选事件取第一项。 */
function sample(seed: number) {
  const w = generateWorld(testOptions({ seed }), TEST_NOW)
  const player = w.players[w.playerId]
  const start = overall(player)
  let injuries = 0
  let transfers = 0
  let events = 0
  for (let d = 0; d < 266; d++) {
    const injury = player.injury
    const strategy = seed % 4
    if (strategy && d === (strategy === 3 ? 18 * 7 : 0)) {
      const offer = careerOffers(w).find(o => o.loan === (strategy === 2))
      if (offer && careerAction(w, { type: 'accept', id: offer.id })) transfers++
    }
    const result = playDay(w, { autoResolve: true })
    if (result.event) {
      events++
      if (w.events[result.event.id]) resolveEvent(w, result.event.id, result.event.choices[0].id)
    }
    if (!injury && player.injury) injuries++
    if (!Number.isFinite(w.finance.balance) || w.finance.balance < 0) throw Error('财务异常 ' + seed)
  }
  const season = w.seasonSummaries[0]
  if (!season || w.season !== 2027 || !w.clubs[w.clubId].squadIds.includes(player.id)) throw Error('换季异常 ' + seed)
  return { appearances: season.appearances, goals: season.goals, growth: overall(player) - start,
    injuries, wage: player.contract.wageWeekly, transfers, events }
}

type Sample = ReturnType<typeof sample>
function report(rows: Sample[]) {
  for (const key of Object.keys(rows[0]) as (keyof Sample)[]) {
    const values = rows.map(r => r[key]).sort((a, b) => a - b)
    if (!values.every(Number.isFinite)) throw Error('非有限数 ' + key)
    const mean = values.reduce((a, b) => a + b, 0) / rows.length
    console.log(key, 'min/mean/median/max', values[0], mean.toFixed(2), values[Math.floor(rows.length / 2)], values.at(-1))
  }
  console.log('完成首季', rows.length, '零出场', rows.filter(r => !r.appearances).length)
}

function group(i: number, count: number, workers: number) {
  return new Promise<Sample[]>((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { i, count, workers } })
    worker.on('message', resolve)
    worker.on('error', reject)
    worker.on('exit', code => { if (code) reject(Error('抽样进程退出 ' + code)) })
  })
}

if (isMainThread) {
  const count = Number(process.argv[2] ?? 1000)
  const workers = Math.min(4, count)
  const groups = await Promise.all(Array.from({ length: workers }, (_, i) => group(i, count, workers)))
  report(groups.flat())
} else {
  const { i, count, workers } = workerData
  const rows: Sample[] = []
  for (let seed = i + 1; seed <= count; seed += workers) rows.push(sample(seed))
  parentPort!.postMessage(rows)
}
