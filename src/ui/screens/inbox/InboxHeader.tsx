import { formatSeasonLabel } from '../../../lib'
import { PageHeader } from '../../components/PageHeader'
import { InboxTabs } from './InboxTabs'
import type { InboxTab } from './inboxTab'

export function InboxHeader({
  season,
  openCount,
  tab,
  onChange,
}: {
  season: number
  openCount: number
  tab: InboxTab
  onChange: (tab: InboxTab) => void
}) {
  return (
    <div className="md:shrink-0">
      <PageHeader
        eyebrow={formatSeasonLabel(season)}
        title="收件箱"
        subtitle={openCount ? `还有 ${openCount} 件事等你回应，请留意截止日期。` : '查看近期消息，或回到今天继续训练。'}
        right={openCount > 0 ? <span className="chip border-accent/30 text-accent">{openCount} 待处理</span> : undefined}
      />
      <InboxTabs tab={tab} onChange={onChange} />
    </div>
  )
}
