import { z } from 'zod'

const terms = {
  car: { kind: 'car', name: '跑车', cost: 500000, upkeep: 2500, change: -0.006 },
  apartment: { kind: 'apartment', name: '小公寓', cost: 300000, upkeep: 1000, change: 0.001 },
} as const

export function personalAssetTerms(id: string) {
  return id === 'car' || id === 'apartment' ? terms[id] : null
}

const asset = z.object({
  id: z.string().min(1), kind: z.enum(['car', 'apartment']), value: z.number().int().positive(),
})

export const personalAssetsSchema = z.array(asset).refine(items =>
  new Set(items.map(item => item.id)).size === items.length, '生活资产编号重复')

export type PersonalAsset = z.infer<typeof asset>