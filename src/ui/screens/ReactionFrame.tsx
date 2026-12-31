import reactions from './reactions.png'
import artwork from './closeups.png'

const poses = { read:0, link:1, gloves:2, tackle:3, strike:4, goal:5, loss:6, coach:7,
  conceded:8, miss:9, beaten:10, assist:11, duel:12, save:13, partner:14, mentor:15 }
export type Pose = keyof typeof poses

export function ReactionFrame({pose, label}: {pose:Pose; label?:string}) {
  const index = poses[pose]%8
  const view = [index%2*627+3, Math.floor(index/2)*313.5+4, 621, 305]
  return <svg viewBox={view.join(' ')} role="img" data-scene={pose} aria-label={label ?? '漫画特写'}
    preserveAspectRatio="xMidYMid slice">
    <image href={poses[pose]>=8 ? reactions : artwork} width="1254" height="1254"/>
  </svg>
}
