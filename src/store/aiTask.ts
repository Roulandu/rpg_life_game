// AI 任务的进程内闸门：预算判定与「同一时刻至多一个在途请求」的中止控制。
// 不落盘、不进存档；store 的 aiActions 负责任务编号与状态写入。
import type { WorldState } from '../domain'
import { isBudgetExhausted } from '../llm'

/** 预算缺省或 ≤0 不限；达到后周报与对话一律改走离线模板。 */
export function budgetHit(world: WorldState): boolean {
  return isBudgetExhausted(world.settings.aiBudgetUsd, world.aiUsage)
}

let controller: AbortController | null = null

/** 开始新任务：先掐掉上一个在途请求，返回本任务的中止信号。 */
export function startTask(): AbortSignal {
  interruptTask()
  controller = new AbortController()
  return controller.signal
}

export function interruptTask(): void {
  controller?.abort()
  controller = null
}
