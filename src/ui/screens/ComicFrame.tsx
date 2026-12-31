import art from './pitch-life.png'
import './comic.css'

const frames = {
  tunnel: [0, 0], academy: [627, 0], locker: [0, 418], goal: [627, 418],
  bench: [0, 836], interview: [627, 836],
}

export function ComicFrame({ scene, focus = 'xMidYMid' }: { scene: keyof typeof frames; focus?: string }) {
  const [x, y] = frames[scene]
  return <svg aria-hidden="true" className="comic-frame" viewBox={[x + 2, y + 2, 623, 414].join(' ')}
    preserveAspectRatio={focus + ' slice'}><image width="1254" height="1254" href={art} /></svg>
}
