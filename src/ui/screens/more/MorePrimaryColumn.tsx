import { House, BriefcaseBusiness, Landmark, Settings, Sparkles, Wallet, HeartHandshake } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { WorldState } from '../../../domain'
import { formatMoney, formatMoneyShort } from '../../../lib'
import { Card, SectionTitle } from '../../components/Card'
import { MenuRow } from './MenuRow'

export function MorePrimaryColumn({ world }: { world: WorldState }) {
  const navigate = useNavigate()

  return (
    <>
      <SectionTitle>场外生活</SectionTitle>
      <Card className="mb-3 p-0">
        <MenuRow icon={<BriefcaseBusiness size={16} />} label="职业中心" hint="转会谈判、合同、代言与关系" onClick={() => navigate('/office')} />
        <MenuRow icon={<Sparkles size={16} />} label="绝技" hint="招牌动作与修炼进度" onClick={() => navigate('/moves')} />
        <MenuRow icon={<House size={16} />} label="家庭生活" hint="家人、感情与异国生活" onClick={() => navigate('/finance?family=1')} />
        <MenuRow icon={<Wallet size={16} />} label="资金运用" hint="存款、投资与账本" onClick={() => navigate('/finance')} />
        <MenuRow icon={<HeartHandshake size={16} />} label="个人团队" hint="队医、心理咨询师与私人教练" onClick={() => navigate('/staff')} />
      </Card>
      <SectionTitle>档案与设置</SectionTitle>
      <Card className="mb-3 p-0">
        <MenuRow icon={<Landmark size={16} />} label="生涯时间线" hint="赛季记录与荣誉" onClick={() => navigate('/timeline')} />
        <MenuRow icon={<Settings size={16} />} label="设置" hint="AI、叙事与数据" onClick={() => navigate('/settings')} />
      </Card>

      <section className="mb-3">
        <SectionTitle>财务概览</SectionTitle>
        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet size={16} className="text-accent" />
              <div>
                <p className="text-[10px] text-dim">可用余额</p>
                <p className="font-mono text-lg text-text">{formatMoney(world.finance.balance)}</p>
              </div>
            </div>
            <div className="text-right text-[10px] text-muted">
              <p>周薪 {formatMoneyShort(world.finance.weeklyWage)}</p>
              <p className="mt-0.5">周支出 {formatMoneyShort(world.finance.weeklyExpenses)}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {world.finance.assets.map((asset) => (
              <span key={asset} className="chip">
                {asset}
              </span>
            ))}
          </div>
        </Card>
      </section>
    </>
  )
}
