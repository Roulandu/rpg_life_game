import type { MatchLineupPlayer, MatchReport } from './matchTypes'

type EntrySource = Pick<MatchReport, 'userPlayed' | 'userStarted' | 'userMinutes'> & Partial<Pick<MatchReport, 'events'>>

/** 伤退后按已有登场事件还原起始分钟，旧档缺少事件时按预计出场时间反推。 */
export function userEntryMinuteOf(report: EntrySource): number {
  if (!report.userPlayed) return 90
  if (report.userStarted) return 0
  return report.events?.find(e => e.type === 'sub' && e.isUser)?.minute ?? 90 - report.userMinutes
}

/** 分钟闸门：非主角恒在场上，主角只在登场分钟之后才算在场上。 */
export function onPitchAt(
  player: Pick<MatchLineupPlayer, 'isUser'>,
  entryMinute: number,
  minute: number,
): boolean {
  return !player.isUser || minute >= entryMinute
}
