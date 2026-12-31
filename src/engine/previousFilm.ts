import type {WorldState} from '../domain'

function history(w:WorldState){
  return w.office?.pitch?.memories??[]
}

export function previousFilm(w:WorldState) {
  if(w.lastMatch?.userPlayed)return w.lastMatch
  const memories=history(w)
  for(const item of memories){
    if(item.club!==w.clubId || item.season!==w.season)continue
    const report=w.fixtures[item.match]?.report
    if(report?.status==='final' && report.userPlayed)return report
  }
}
