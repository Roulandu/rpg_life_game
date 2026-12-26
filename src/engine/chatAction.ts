import { preparedAction, type ChatActionProposal, type WorldState } from '../domain'
import { applyEffects } from './effects'
import { remember } from './contactMemory'

function sameEffects(given: ChatActionProposal, expected: ChatActionProposal) {
  if (given.targetId !== expected.targetId || given.context !== expected.context || given.label !== expected.label) return false
  if (!Array.isArray(given.effects) || given.effects.length !== expected.effects.length) return false
  return expected.effects.every((e, i) => {
    const value = given.effects[i]
    return value?.op === e.op && value.delta === e.delta && Object.keys(value).length === 2
  })
}

export function applyChatActionProposal(world: WorldState, proposal: ChatActionProposal): string | undefined {
  const action = preparedAction(world, proposal.actionId)
  if (!action || !sameEffects(proposal, action)) return undefined
  const person = action.targetId ? world.relationships[action.targetId] : undefined
  const before = person?.trust ?? 0
  applyEffects(world, action.effects, action.label)
  if (person) {
    const delta = Math.round((person.trust - before) * 10) / 10
    remember(world, person, { kind: '对话', weight: 2, text: action.label + '，信任 +' + delta })
  }
  world.aiAction = { season: world.season, week: world.week, actionId: action.actionId }
  return action.label
}