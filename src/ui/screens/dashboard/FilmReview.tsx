import {useState} from 'react'
import {parseTouch,type PitchStory} from '../../../domain'
import {RecordedTouch} from '../matchday/DuelReplay'
import './reviewFilm.css'

type Trial=NonNullable<PitchStory['trial']>
const moves:Record<string,string>={
  dribble:'突破',combine:'传切',split:'斜塞',shoot:'射门',arc:'旋风弧线',long:'远射',
  square:'横传',rebound:'补射',layoff:'回做',press:'反抢',recover:'落位',
  anticipate:'抢先断球',block:'封堵',launch:'直塞反击',reset:'稳住球权',
}
function action(input:string){return input.split('@')[0].split(':').at(-1)??''}
function aimText(input:string){
  const aim=parseTouch(input)
  if(!aim)return '暂无坐标'
  return (aim.x<46?'左侧':aim.x>54?'右侧':'中路')+'落点'
}

export function coachRead(t:Trial){
  const key=action(t.path.at(-1)!)
  if(key==='press')return t.success?'丢球后你又抢了回来。':'反抢没能拦住他。'
  if(key==='rebound')return t.scored?'这脚补射，赢在你比他先追到第二点。':'补射没进。下次盯住第二点。'
  if(key==='recover')return t.success?'你退回来补了那个空当。':'这一步回得晚了。'
  if(t.scored)return ['square','split','launch','layoff'].includes(key)?'你把进球的机会给了队友。':'把你破门的那一脚倒回去。'
  return t.success?'看这里。':'这一球，我们再看一遍。'
}

export function teammateRead(t:Trial,keeper:boolean,defender:boolean){
  if(keeper)return '我来封近角。你守门线，还是直接出击？'
  if(defender)return '你顶上去，我来封他回传。咱俩一起夹他？'
  const steps=t.path.map(action)
  if(steps.some((s,i)=>s==='square' && ['press','recover'].includes(steps[i+1])))return '那脚横传被断了。下次我先往外拉，给你留条斜线。'
  if(steps.includes('shoot'))return '你起脚的时候，两个人都往你那儿挤。下次我从他们背后插。你敢传，我就敢跑。'
  return '再碰上这阵势，我就往斜里跑。你敢传，我就敢接。'
}

function Mark({input}:{input:string}){
  const aim=parseTouch(input)
  if(!aim)return null
  const x=aim.x*5
  const y=aim.y*3.1
  return <svg aria-label="当时的瞄准位置" viewBox="0 0 500 310" className="rounded-xl">
    <rect width="500" height="310" fill="#096b58"/>
    <path d="M35 310V20H465V310M170 20V5H330V20M102 20V127H398V20M187 127Q250 199 313 127" stroke="#def9ee" strokeWidth="5" fill="none"/>
    <path d={'M270 269L'+x+' '+y} stroke="#eeff88" strokeWidth="8" strokeDasharray="18 9"/>
    <circle cx="270" cy="269" r="16" fill="white"/>
    <circle cx={x} cy={y} r="22" fill="#dfff4d" stroke="#08162c" strokeWidth="7"/>
  </svg>
}

export function FilmReview({trial,keeper,defender}:{trial:Trial;keeper:boolean;defender:boolean}){
  const [selected,pick]=useState(trial.path.length-1)
  const input=trial.path[selected]
  const last=selected===trial.path.length-1
  return <section className="trial-film">
    <div className="film-watch">
      {last?<RecordedTouch defense={defender} id={input} success={trial.success} keeper={keeper}/>:<Mark input={input}/>}
      <div><b>回看决选　/　{last?'最后一脚':'第 '+(selected+1)+' 步'}</b>
        <p>{last?trial.line:aimText(input)}</p></div>
    </div>
    {trial.path.length>1 && <div aria-label="决选动作" role="group">
      {trial.path.map((step,i)=><button key={i} aria-pressed={selected===i}
        aria-label={'第 '+(i+1)+' 步 · '+(moves[action(step)]??'触球')} onClick={()=>pick(i)}>
        {moves[action(step)]??'触球'}</button>)}
    </div>}
  </section>
}
