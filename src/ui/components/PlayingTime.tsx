import { PROMISE_GAMES, promisedMinutes } from '../../domain'
import type { WorldState } from '../../domain'

export function PromiseTerms({ role }: { role: string }) {
  return <p className="mb-2 text-xs leading-relaxed">
    前 {PROMISE_GAMES} 场可出战联赛承诺 {promisedMinutes(role)} 分钟，未达标补偿两周工资。
  </p>
}

export function PlayingTime({ world }: { world: WorldState }) {
  const record = world.office?.playingTime
  if (!record) return null
  const target = promisedMinutes(world.office?.promise)
  const verdict = record.minutes >= target ? '已兑现，教练信任提升' : '未兑现，已补偿两周工资'
  return (
    <div className="my-2 space-y-1 text-xs leading-relaxed">
      <p className="font-semibold">出场承诺 · {record.games}/{PROMISE_GAMES} 场 · {record.minutes}/{target} 分钟</p>
      <progress className="h-2 w-full accent-current" aria-label="承诺分钟进度" value={Math.min(record.minutes, target)} max={target} />
      <p className="text-muted">{record.games === PROMISE_GAMES ? verdict : '只计联赛，赛前伤停或体能低于 38 时顺延。'}</p>
    </div>
  )
}