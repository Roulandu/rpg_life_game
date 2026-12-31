import artwork from './closeups.png'

const poses = { read:0, link:1, save:2, tackle:3, strike:4, goal:5, loss:6, coach:7, assist:1, duel:3 }
export type Pose = keyof typeof poses

export function ReactionFrame({pose, label}: {pose:Pose; label?:string}) {
  const index = poses[pose]
  const view = [index%2*627+3, Math.floor(index/2)*313.5+4, 621, 305]
  return <svg viewBox={view.join(' ')} role="img" data-scene={pose} aria-label={label ?? '漫画特写'}
    preserveAspectRatio="xMidYMid slice">
    <image href={artwork} width="1254" height="1254"/>
  </svg>
}
