import type {MatchReport} from '../../../domain'
import {ReactionFrame} from '../ReactionFrame'
import './benchView.css'

type Scored=MatchReport['goals'][number] & {score:string}

function verb(g:Scored) {
  const [home,away]=g.score.split('–').map(Number)
  const diff=g.side==='home'?home-away:away-home
  if(diff===0)return '扳平比分'
  if(diff===1)return '取得领先'
  return diff<0?'扳回一球':'扩大领先'
}

export function GoalBeat({match,goal:g}:{match:MatchReport;goal:Scored}){
  const number=match.lineups?.[g.side].find(p=>p.id===g.scorerId)?.number
  const team=g.side==='home'?match.homeName:match.awayName
  return <div className="goal-beat" aria-label="进球分镜" role="status">
    <ReactionFrame pose="goal" label="进球庆祝"/>
    <div>
      <p>{g.minute}′　{team}</p>
      <strong>{number && number+' 号 · '}{g.scorerName}</strong>
      <p><b>{verb(g)}　{g.score}</b></p>
      {g.assistName && <p>{g.assistName} 助攻</p>}
    </div>
  </div>
}
