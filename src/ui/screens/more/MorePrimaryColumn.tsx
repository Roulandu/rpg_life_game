import { UserRound, BriefcaseBusiness, Landmark, Settings, Wallet } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card, SectionTitle } from '../../components/Card'
import { MenuRow } from './MenuRow'

export function MorePrimaryColumn() {
  const navigate = useNavigate()

  return (
    <>
      <SectionTitle>个人档案</SectionTitle>
      <Card className="mb-3 p-0">
        <MenuRow icon={<UserRound size={16} />} label="球员档案" hint="赛季表现与职业履历" onClick={() => navigate('/profile')} />
        <MenuRow icon={<BriefcaseBusiness size={16} />} label="职业中心" hint="转会谈判、合同、代言与关系" onClick={() => navigate('/office')} />
        <MenuRow icon={<Wallet size={16} />} label="足球收入" hint="工资、代言与训练开销" onClick={() => navigate('/finance')} />
      </Card>
      <SectionTitle>档案与设置</SectionTitle>
      <Card className="mb-3 p-0">
        <MenuRow icon={<Landmark size={16} />} label="生涯时间线" hint="赛季记录与荣誉" onClick={() => navigate('/timeline')} />
        <MenuRow icon={<Settings size={16} />} label="设置" hint="AI、叙事与数据" onClick={() => navigate('/settings')} />
      </Card>

    </>
  )
}
