import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useGameStore } from '../../store'
import { PitchSound, scoringEnd } from './pitchSound'

export function MatchSound({ home, away }: { home: number; away: number }) {
  const playback = useGameStore(s => s.livePlayback)
  const sound = useRef<PitchSound | null>(null)
  const last = useRef({ home, away, carrier: playback.carrierId })
  const [on, setOn] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => () => { sound.current?.close(); sound.current = null }, [])
  useEffect(() => {
    const { ballX, carrierId, phase } = playback
    sound.current?.focus(phase === 'awaiting' || phase === 'paused')
    const end = scoringEnd(last.current.home, last.current.away, home, away)
    if (end !== undefined) sound.current?.goal(end)
    else if (phase === 'playing' && carrierId && last.current.carrier !== carrierId) sound.current?.touch(ballX)
    last.current = { home, away, carrier: carrierId }
  }, [home, away, playback, on])

  async function toggle() {
    setError(false)
    if (sound.current) {
      sound.current.close()
      sound.current = null
      setOn(false)
      return
    }
    let channel: PitchSound | null = null
    try {
      channel = new PitchSound()
      sound.current = channel
      setOn(true)
      await channel.start()
    } catch {
      if (channel !== sound.current) return
      channel?.close()
      sound.current = null
      setOn(false)
      setError(true)
    }
  }

  return <button type="button" className="btn-ghost px-2" aria-pressed={on} aria-label="现场声"
    title={on ? '关闭现场声' : '开启现场声'} onClick={toggle}>
    {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    {error && <span role="status">现场声不可用</span>}
  </button>
}
