import { z } from 'zod'

export const behaviorKeys = ['big', 'late', 'fox', 'solo', 'creator', 'fragile', 'leader', 'rally'] as const
export type BehaviorKey = typeof behaviorKeys[number]

export const behaviorGuide: Record<BehaviorKey, [string, string, string]> = {
  big: ['大场面先生', '杯赛、国际赛或末三轮参与进球', '关键战射门和助攻每级提高 2 个百分点'],
  late: ['终场杀手', '第 80 分钟起进球或助攻', '最后十分钟射门和助攻每级提高 2 个百分点'],
  fox: ['禁区之狐', '把握门前机会、单刀或补射', '门前射门每级提高 3 个百分点'],
  solo: ['独狼', '单场至少两次单干，多于传球', '射门每级提高 2 个百分点，单干降低队友信任'],
  creator: ['中场指挥官', '单场至少两次组织，多于单干', '助攻选择每级提高 3 个百分点'],
  fragile: ['玻璃人', '比赛受伤后形成，健康出场会减弱', '比赛伤病风险每级相对增加 10%'],
  leader: ['更衣室领袖', '助攻队友或两次成功防守', '带动全队时每级增加 1 点队友信任'],
  rally: ['逆境之王', '曾经落后，参与进球并追平或逆转', '再次扳回局面时每级增加 1 点教练信任'],
}

const keySchema = z.enum(behaviorKeys)
const labels = z.string().min(1).max(160)
export const behaviorSchema = z.object({
  appearances: z.number().int().nonnegative(),
  points: z.record(keySchema, z.number().int().min(0).max(18)),
  evidence: z.partialRecord(keySchema, labels),
  changes: z.array(labels).max(6),
  last: labels.optional(),
  identity: z.enum(['solo', 'creator']).optional(),
}).strict().refine(b => b.points.solo < 6 || b.points.creator < 6)

export type Behavior = z.infer<typeof behaviorSchema>

export function newBehavior(): Behavior {
  return {
    appearances: 0, evidence: {}, changes: [],
    points: { big: 0, late: 0, fox: 0, solo: 0, creator: 0, fragile: 0, leader: 0, rally: 0 },
  }
}

export function traitLevel(b: Behavior | undefined, key: BehaviorKey) {
  return Math.floor((b?.points[key] ?? 0) / 6)
}
