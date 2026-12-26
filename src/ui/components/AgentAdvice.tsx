
import type { careerOffers } from '../../store'

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const money = (amount: number) => gbp.format(amount / 100)

type Agent = ReturnType<typeof careerOffers>[number]['agent']

export function AgentAdvice({ agent }: { agent: Agent }) {
  return (
    <div className="mb-2 border-l-2 border-accent/40 pl-2 text-xs leading-relaxed text-muted">
      <p className="font-medium text-text">经纪人建议 · {agent.name} · 谈判能力 {agent.skill}</p>
      <p>{agent.tip}</p>
      {agent.risk > 0 && <p className="font-semibold text-warn">再谈撤回风险 {agent.risk}%</p>}
      {agent.net > 0 && <p>签字费 {money(agent.net + agent.commission)} · 佣金 5% {money(agent.commission)} · 签字费实收 {money(agent.net)}</p>}
    </div>
  )
}