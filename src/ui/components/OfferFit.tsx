import { ATTR_LABELS, type WorldState } from '../../domain'
import { formatMoney } from '../../lib'
import type { careerOffers } from '../../store'

type Fit = ReturnType<typeof careerOffers>[number]['fit']

type Props = { fit: Fit; world: WorldState; expiresWeek: number }

export function OfferFit({ fit, world, expiresWeek }: Props) {
  const left = (expiresWeek - world.week) * 7 + 7 - world.day
  return (
    <div className="my-2 space-y-1 text-xs leading-relaxed text-muted">
      {left ? <p>本轮报价至第 {expiresWeek} 周周日 · 还剩 {left} 天</p>
        : <p className="font-semibold text-warn">本轮报价今日截止 · 推进前可签约</p>}
      <p><span className="font-semibold text-accent">{fit.need}</span>
        {fit.estimated && ' · 海外球探估计'} · 同位置 {fit.rivals} 人
        {fit.rivals > 0 && '，最高能力 ' + fit.strongest}
      </p>
      <p>主帅 · {fit.philosophy} · 看重{ATTR_LABELS[fit.attr]} · 引援评分 {fit.coachBonus > 0 ? '+' : ''}{fit.coachBonus}</p>
      <p>转会预算 {formatMoney(fit.feeLimit)} · 赛季薪酬上限 {formatMoney(fit.wageLimit)}</p>
    </div>
  )
}