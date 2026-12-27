import { clamp, museumItems, type WorldState } from '../domain'

export function remember(w: WorldState, id: string) {
  const museum = w.office?.museum
  if (!museum || museum.season === w.season) return null
  const item = museumItems(w).find(row => row.id === id)
  if (!item) return null
  museum.featured = item.id
  museum.season = w.season
  const user = w.players[w.playerId]
  user.morale = clamp(user.morale + 2, 0, 100)
  return '重温 ' + item.season + ' 赛季的「' + item.title + '」'
}
