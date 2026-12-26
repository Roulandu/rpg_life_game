import { it, expect } from 'vitest'
import { eventTemplatesOfPack } from '../../src/domain/eventContent'
import { eventTemplateById } from '../../src/domain'

it('四条场外线都有独立后续，全部只按日程投放，结果文案和选择齐全', () => {
  const pack = eventTemplatesOfPack('after-hours')
  expect(pack).toHaveLength(8)
  for (const t of pack) {
    expect(t.scheduled).toBe(true)
    expect(t.choices.map(c => c.id)).toContain('decline')
    for (const c of t.choices) expect(t.resultTexts?.[c.id]).toBeTruthy()
    if (!t.id.endsWith('_return')) expect(eventTemplateById(t.id + '_return')?.scheduled).toBe(true)
  }
})