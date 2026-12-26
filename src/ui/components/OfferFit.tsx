import { formatMoney } from '../../lib'
import type { careerOffers } from '../../store'

type Fit = ReturnType<typeof careerOffers>[number]['fit']

export function OfferFit({ fit }: { fit: Fit }) {
  return (
    <div className="my-2 space-y-1 text-xs leading-relaxed text-muted">
      <p><span className="font-semibold text-accent">{fit.need}</span>
        {fit.estimated && ' · 海外球探估计'} · 同位置 {fit.rivals} 人
        {fit.rivals > 0 && '，最高能力 ' + fit.strongest}
      </p>
      <p>转会预算 {formatMoney(fit.feeLimit)} · 赛季薪酬上限 {formatMoney(fit.wageLimit)}</p>
    </div>
  )
}