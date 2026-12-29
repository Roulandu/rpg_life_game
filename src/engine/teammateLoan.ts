import { eventTemplateById, type EventChoice, type GameEvent, type WorldState } from '../domain'
import { remember } from './contactMemory'
import { applyEffects } from './effects'

const LOAN = 'fn_teammate_loan'
const REPAYMENT = '队友还款'

/** 旧版本的借款允许重复触发，没有写入 once。只补派发记录，不推测玩家的选择。 */
export function rememberPreviousLoan(w: WorldState, events: GameEvent[]) {
  if (w.eventOnceUsed.includes(LOAN)) return
  if (events.some(e => e.templateId === LOAN)) w.eventOnceUsed = [...w.eventOnceUsed, LOAN].sort()
}

/** 已处理的借款只保存实际选项。旧版保留全部选项，不能据此推测曾经借过钱。 */
export function recordLoanChoice(w: WorldState, event: GameEvent, choice: EventChoice) {
  event.choices = [choice]
  rememberPreviousLoan(w, [event])
  const person = Object.values(w.relationships).find(r => r.role === 'teammate' && event.body.startsWith(r.nameZh))
  if (person && w.office) remember(w, person, { kind: '对话', weight: 2, text: event.resultText! })
}

function loanDue(w: WorldState) {
  const week = w.season * w.totalWeeks + w.week
  return Object.values(w.events).find(e => e.templateId === LOAN && e.source === 'template'
    && e.status === 'resolved' && e.choices.length === 1 && e.choices[0].id === 'lend'
    && e.season * w.totalWeeks + e.week === week - 1)
}

export function repayTeammateLoan(w: WorldState) {
  if (!w.eventOnceUsed.includes(LOAN)) return
  const loan = loanDue(w)
  if (!loan || w.finance.ledger.some(e => e.label === REPAYMENT && e.season === w.season && e.week === w.week)) return
  const choice = eventTemplateById(LOAN)?.choices.find(c => c.id === 'lend')
  const cash = choice?.effects.find(e => e.op === 'money')
  if (!cash || cash.delta >= 0) return
  applyEffects(w, [{ op: 'money', delta: -cash.delta }], REPAYMENT)
  const body = `发薪日到了。队友按约转回 £${-cash.delta}，上周的借款已经结清。`
  loan.resultText += ' ' + body
  w.news.unshift({ id: 'repaid:' + loan.id, title: REPAYMENT, body, kind: 'teammate',
    season: w.season, week: w.week, day: w.day })
  w.news = w.news.slice(0, 80)
}
