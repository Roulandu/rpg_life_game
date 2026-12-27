import { ceremonies, displayName, wallProgress, type Ceremony, type WorldState } from '../domain'

export function legendAction(w: WorldState, id: Ceremony) {
  if (!ceremonies(w).includes(id)) return null
  const wall = w.office!.wall!
  const { apps, years, contributions, rating, titles, support } = wallProgress(w)
  const club = w.clubs[w.clubId]
  const player = w.playerId
  const name = displayName(w.players[player])
  if (id === 'join') {
    wall.unshift({ club: club.id, team: club.nameZh, player, name, season: w.season,
      apps, years, contributions, rating, titles, support })
    return name + '入选' + club.nameZh + '传奇墙。'
  }
  const row = wall.find(e => e.club === w.clubId && e.player === player)!
  Object.assign(row, { apps, years, titles, contributions })
  if (id === 'seal') {
    row.number = w.office!.shirts!.byId[player]
    return club.nameZh + '永久封存了 ' + row.number + ' 号球衣。'
  }
  row.stand = row.name + '看台'
  return club.stadium + '揭幕了' + row.stand + '。'
}
