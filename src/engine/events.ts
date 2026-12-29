import type { GameEvent, WorldState } from '../domain'
import { buildDraftContext, interpolate, resultTextFor } from './data/eventTemplates'
import { acquireFromEvent } from './personalAssets'
import { continueStory } from './afterHours'
import { eventTemplateById } from '../domain'
import { applyEffects } from './effects'
import { eventNewsKindOf } from './eventNewsKind'
import { recordLoanChoice } from './teammateLoan'

/** 选项结算：效果落地 + 生活方式购置的资产登记。 */
export function resolveEvent(
  world: WorldState,
  eventId: string,
  choiceId: string,
): GameEvent | null {
  const event = world.events[eventId]
  if (!event || event.status !== 'open') return null
  const template = eventTemplateById(event.templateId)
  const choices = template?.scheduled ? template.choices : event.choices
  const choice = choices.find((item) => item.id === choiceId)
  if (!choice) return null

  if (event.templateId === 'lifestyle_purchase' && !acquireFromEvent(world, choice)) return null
  const category = event.templateId === 'lifestyle_purchase' ? 'purchase' : 'other'
  applyEffects(world, choice.effects, event.title, category)

  // 结果文案也走同一套插值：数据包里写 {coach}，落地时必须是真人的中文名。
  const resultText = interpolate(
    resultTextFor(event.templateId, choice.id) ?? `${choice.label}。`,
    buildDraftContext(world, null),
  )
  event.status = 'resolved'
  continueStory(world, event.templateId, choice.id)
  event.resultText = resultText
  if (event.templateId === 'fn_teammate_loan') recordLoanChoice(world, event, choice)
  world.news.unshift({
    id: `news:event:resolved:${event.id}`,
    season: world.season,
    week: world.week,
    day: world.day,
    title: `已处理：${event.title}`,
    body: resultText,
    kind: eventNewsKindOf(event.sender),
  })
  world.news = world.news.slice(0, 80)
  return event
}
