import type { Effect, WorldState } from './types'
import { contactKey, validContact } from './contactMemory'

export interface ChatActionProposal {
  actionId: string
  targetId?: string
  context?: string
  label: string
  effects: Effect[]
}

interface ChatAction {
  label: string
  effects: Effect[]
}

const CHAT_ACTIONS: Record<string, ChatAction> = {
  talk_coach: {
    label: '与教练谈话',
    effects: [
      { op: 'coachTrust', delta: 2 },
      { op: 'morale', delta: 1 },
    ],
  },
  rest: {
    label: '休息调整',
    effects: [
      { op: 'fitness', delta: 4 },
      { op: 'sharpness', delta: -1 },
    ],
  },
  extra_training: {
    label: '主动加练',
    effects: [
      { op: 'sharpness', delta: 3 },
      { op: 'fitness', delta: -4 },
      { op: 'coachTrust', delta: 1 },
    ],
  },
  media_interview: {
    label: '接受采访',
    effects: [
      { op: 'mediaRep', delta: 2 },
      { op: 'fanRep', delta: 1 },
    ],
  },
}


export function chatLabel(id?: string) {
  return id && Object.hasOwn(CHAT_ACTIONS, id) ? CHAT_ACTIONS[id].label : null
}

function actionLocked(w: WorldState) {
  return w.retired || w.pendingDayPlan || w.lastMatch?.status === 'live' ||
    (w.aiAction?.season === w.season && w.aiAction.week === w.week)
}

export function preparedAction(w: WorldState, actionId: string): ChatActionProposal | null {
  if (!chatLabel(actionId) || actionLocked(w)) return null
  const action = CHAT_ACTIONS[actionId]
  const proposal: ChatActionProposal = { actionId, label: action.label, effects: action.effects.map(e => ({ ...e })),
    context: [w.playerId, w.season, w.week, w.clubId].join(':') }
  if (actionId === 'rest') return proposal
  const role = actionId === 'media_interview' ? 'media' : 'coach'
  const r = Object.values(w.relationships).find(p => p.role === role)
  if (!r || !validContact(r) || w.relationships[r.id] !== r) return null
  proposal.targetId = r.id
  proposal.context += ':' + contactKey(r, w.clubId)
  return proposal
}
