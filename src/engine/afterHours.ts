import { careerDay, eventTemplateById, type StoryLine, type WorldState } from '../domain'

export function startStory(w: WorldState, line: StoryLine) {
  const state = w.office?.stories
  if (!state || state.started[line] === w.season || state.queue.some(q => q.line === line)) return
  state.started[line] = w.season
  state.queue.push({ line, due: careerDay(w) + 1, follow: false })
}

export function continueStory(w: WorldState, template: string, choice: string) {
  if (template === 'injury_concern') return startStory(w, 'recovery')
  if (choice !== 'accept' || !eventTemplateById(template)?.scheduled) return
  const line = template.slice(4) as StoryLine
  const state = w.office!.stories!
  if (state.started[line] !== w.season || state.queue.some(q => q.line === line)) return
  state.queue.push({ line, due: careerDay(w) + 14, follow: true })
}

export function dueStory(w: WorldState) {
  const state = w.office?.stories
  if (!state || (w.week === w.totalWeeks && w.day >= 4)) return
  const index = state.queue.findIndex(q => q.due <= careerDay(w))
  if (index < 0) return
  const item = state.queue[index]
  const template = eventTemplateById('off_' + item.line + (item.follow ? '_return' : ''))
  if (!template?.scheduled) return
  state.queue.splice(index, 1)
  state.started[item.line] = w.season
  return template
}