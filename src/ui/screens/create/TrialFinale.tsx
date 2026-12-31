import {sequenceView,type KeyMoment} from '../../../domain'
import {ComicFrame} from '../ComicFrame'
import {DuelReplay} from '../matchday/DuelReplay'
import {ReactionFrame} from '../ReactionFrame'
import './trial.css'

type Props={m:KeyMoment;rival?:string}
function defending(m:KeyMoment){
  return ['DEF','GK'].includes(m.duel?.field?.role??'')
}

function mission(m:KeyMoment){
  if(m.duel?.field?.role==='GK')return '守住平局。看准摆腿再扑，拿稳就找反击。'
  if(defending(m))return '守住平局。先堵住他，再找队友。'
  return '看准队友的跑位，选招后瞄准亮圈。'
}

export function TrialHeader({m,rival,done}:Props & {done:boolean}){
  const title=rival?'宿敌登场 · '+rival:'最后十分钟，追平比分'
  const score=defending(m)?'1 – 1':'1 – 2'
  return <header className="panel-ink trial-scene flex flex-col justify-end gap-1 rounded-2xl p-4">
    <ComicFrame scene={rival?'academy':'tunnel'} focus="xMidYMin"/>
    <p className="comic-kicker">青训序章　/　{rival?'决选':'初试'}　·　{done?'终场':'80′　'+score}</p>
    <h1 className="text-2xl font-black">{done?rival?'三份邀请，选你的主场':'接下来，写上你的名字':title}</h1>
    {!done && <p className="max-w-[75%] text-sm">{mission(m)}</p>}
  </header>
}

type Last=NonNullable<NonNullable<ReturnType<typeof sequenceView>>['last']>
function scout(last:Last,m:KeyMoment) {
  if(last.success && last.option.assistOnSuccess)return '你看见了空当，也等到了队友启动。'
  if(last.success && last.option.goalOnSuccess)return '这一脚，我们会带回去给教练看。'
  if(defending(m))return last.success?'能稳住阵脚。下次多看一眼反击的路线。':'这一球值得倒回去看。先认准线路，再动。'
  return last.success?'拿住球之后，抬头看远端。':'下一次，让对手先把重心交出来。'
}

function resultLine(m:KeyMoment,goal?:boolean){
  if(defending(m))return goal?'反击取胜':'战平'
  return goal?'追平比分':'差一球'
}

export function TrialFinale({m,rival}:Props){
  const {last,history}=sequenceView(m)!
  if(!last)return null
  const goal=last.success && (last.option.goalOnSuccess || last.option.assistOnSuccess)
  const score=(goal?'2':'1')+' – '+(defending(m)?'1':'2')
  return <section className="trial-end" aria-live="polite">
    <DuelReplay moment={m}/>
    <div className="score-reveal flex items-center justify-between">
      <strong className="text-xl font-black italic">终场比分　{score}</strong>
      <b>{resultLine(m,goal)}</b>
    </div>
    <div className="scout-reveal trial-opinion">
      <ReactionFrame pose={goal?'goal':last.success?'read':'loss'}/>
      <div><h2>{rival?'对阵'+rival+' · 试训结束':'球探评价'}</h2>
        <p>{scout(last,m)}{!last.success && '试训失手也能签约。'}</p>
      </div>
    </div>
    <p className="scout-reveal px-3 pb-3 text-xs leading-5">{history.join(' → ')}</p>
  </section>
}
