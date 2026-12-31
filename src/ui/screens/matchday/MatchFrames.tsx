import {aerialEnd,sequenceView,type KeyMoment} from '../../../domain'
import frames from '../secondBall.png'

const scenes=['高空抢点','头球解围','第二落点','反抢','反击接应','扑救后出球','门前对峙','点球点'] as const
type Frame=typeof scenes[number]

function nextFrame(m:KeyMoment):Frame|undefined {
  const stage=sequenceView(m)?.stage
  if(stage==='loose')return '第二落点'
  if(stage==='press')return m.kind==='save'?undefined:'反抢'
  if(stage==='finish')return '门前对峙'
  if(stage==='counter')return m.kind==='save'?'扑救后出球':'反击接应'
}

export function matchFrame(m:KeyMoment):Frame|undefined {
  if(m.outcome)return
  if(m.sequence?.length)return nextFrame(m)
  if(m.kind==='penalty')return '点球点'
  if(m.kind==='oneOnOne')return '门前对峙'
  const end=aerialEnd(m)
  if(end)return end==='attack'?'高空抢点':'头球解围'
}

export function MatchFrame({scene}:{scene:Frame}){
  const i=scenes.indexOf(scene)
  const box=[i%2*627+4,Math.floor(i/2)*313.5+4,619,305]
  return <svg key={scene} viewBox={box.join(' ')} role="img" data-scene={scene} aria-label="漫画特写" preserveAspectRatio="xMidYMid slice">
    <image href={frames} width="1254" height="1254"/>
  </svg>
}
