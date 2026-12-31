import type {KeyMoment} from '../../../domain'

const names:Record<string,string>={
  dribble:'虚晃变向',solo:'个人突破',masterRun:'突破',link:'接应配合',combine:'传切',
  safe:'回传',press:'反抢',recover:'回追',layoff:'回做',shoot:'射门',masterShot:'绝技射门',
  rebound:'补射',square:'横传',split:'直塞',launch:'反击长传',reset:'稳住球权'
}

export function actionTitle(m:KeyMoment){
  if(!m.sequence?.length || !m.id.startsWith('km:read:'))return m.titleZh
  const actions=m.sequence.map(id=>names[id.split('@')[0].split(':')[2]])
  return actions.every(Boolean)?actions.join(' → '):m.titleZh
}
