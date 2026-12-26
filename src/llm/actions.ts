import { chatLabel, preparedAction, type ChatActionProposal, type WorldState } from '../domain'

export type ChatActionId = 'none' | 'talk_coach' | 'rest' | 'extra_training' | 'media_interview'

export function actionUsedThisWeek(world: WorldState): boolean {
  return world.aiAction?.season === world.season && world.aiAction.week === world.week
}

export function resolveChatAction(world: WorldState, actionId: ChatActionId): ChatActionProposal | null {
  return preparedAction(world, actionId)
}

export function actionLabelFor(actionId: string | undefined): string | null {
  return chatLabel(actionId)
}