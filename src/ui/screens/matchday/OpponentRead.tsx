import {FilmChallenge} from './FilmChallenge'
import {useState} from 'react'
import {baitSide,defenseCredit,saveScene,type KeyMoment,filmRead,positionGroup,type FilmRead,type WorldState} from '../../../domain'
import {nextFixtureOf,opponentOfClub} from '../../gameHelpers'
import rival from '../rivalStudy.png'
import './opponent.css'

function saveVoice(moment:KeyMoment,side:string) {
  const fake=baitSide(moment)
  if(fake && defenseCredit(moment)?.won){
    return '“他识破了上次的'+(fake>0?'右':'左')+'侧假动作。现在他会防'+side+'边，咱们反过来骗他。”'
  }
  if(moment.id.includes(':glove:'))return '“看这只手，连'+side+'边都够得着。先骗他挪半步再打。”'
  if(saveScene(moment)==='cross')return '“传中一来他就往'+side+'边靠。下回你先往那边跑，再突然折回来。”'
  if(saveScene(moment)==='rush')return '“他出击很快。先往'+side+'边趟半步，再扣回来。”'
  return '“他敢往'+side+'边扑。我先朝那边摆腿，等他挪脚。”'
}

function study(read:FilmRead,w:WorldState) {
  const side=read.side==='L'?'左':'右'
  if(read.kind==='rebound')return {frame:2,role:'DEF',verb:side+'侧补射破门',
    voice:'“扑出去还不算完。第二点我跟他一起跑，封住'+side+'边！”',
    answer:'迎球就打，别等中卫站稳。也可以回做，让身后的人来。'}
  if(read.kind==='study')return {frame:0,role:'GK',verb:'射向'+side+'角',
    voice:'“他起脚的时候，我先往'+side+'边压一步。”',
    answer:'等他先扑，或向'+side+'假射再改打另一角。'}
  const moment=w.lastMatch?.keyMoments?.find(m=>m.minute===read.minute)
  if(read.kind==='bait' && moment?.kind==='save') {
    const scene=saveScene(moment)
    const verb=({cross:'传中时移向',rush:'出击压向',close:'门线扑向'})[scene]+side+'侧'
    const voice=saveVoice(moment,side)
    return {frame:1,role:'FWD',verb,voice,answer:'先别交出重心。假跑过去，看第二步的落脚点。'}
  }
  if(read.kind==='bait')return {frame:1,role:'FWD',verb:'选择'+side+'侧防守',
    voice:'“他上次选了'+side+'边。先把肩膀往那边沉，看他跟不跟。”',
    answer:'别跟第一下。等他把球趟出去，再封第二步。'}
  return {frame:2,role:'DEF',verb:'传向'+side+'路',
    voice:'“盯紧他的'+side+'路接应。让他以为，还是上场那个空当。”',
    answer:'把球分到另一翼，或等盯防人换边再送直塞。'}
}

export function StudyPanel({frame}:{frame:number}) {
  return <svg aria-hidden="true" viewBox={'4 '+(frame*313.5+5)+' 1246 303'} preserveAspectRatio="xMidYMid slice">
    <image href={rival} width="1254" height="1254"/>
  </svg>
}

function unavailable(w:WorldState) {
  return w.retired || !!w.players[w.playerId].injury
}

function findOpponent(w:WorldState,role:string,ids:string[]) {
  return ids.map(id=>w.players[id]).find(p=>p && !p.injury && positionGroup(p.position)===role)
}

function Exercise({w,answer,read}:{w:WorldState;answer:boolean;read:FilmRead}){
  if(!answer || read.kind!=='bait' || w.players[w.playerId].position==='GK')return null
  return <FilmChallenge key={w.lastMatch!.fixtureId} world={w} read={read}/>
}

export function OpponentRead({world:w}:{world:WorldState}) {
  const [answer,show]=useState(false)
  const read=filmRead(w.lastMatch)
  const next=nextFixtureOf(w,w.clubId)
  if(!read || !next || unavailable(w))return null
  const opponent=opponentOfClub(w,next,w.clubId)
  if(!opponent)return null
  const plan=study(read,w)
  const player=findOpponent(w,plan.role,opponent.squadIds)
  return <><section className="film-scene" aria-label="对手的录像室">
    <div><StudyPanel frame={answer?3:plan.frame}/>
      <span>{answer?'返程途中':opponent.nameZh+' · 录像室'}</span>
    </div>
    <p><b>{answer?'你的应对':player?.nameZh??'对手'}　/　{read.minute}′ {plan.verb}</b>
      {answer?plan.answer:plan.voice}</p>
    <button type="button" aria-expanded={answer} onClick={()=>show(!answer)}>{answer?'再看一遍对手的部署':'我该怎么破？　→'}</button>
  </section>
    <Exercise w={w} answer={answer} read={read}/>
  </>
}
