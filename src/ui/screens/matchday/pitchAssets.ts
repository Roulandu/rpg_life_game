import { useEffect, useState } from 'react'
import stands from './grandstand.webp'
import turf from './turf.webp'
import squad from './stride.webp'

type AssetState = 'pending' | 'ready' | 'fallback'

let pending: Promise<AssetState> | undefined
let prepared = false

async function decode(src: string) {
  const image = new Image()
  image.decoding = 'async'
  image.src = src
  await image.decode()
}

// The dashboard and a direct live-match route can enter this in the same tick.
function prepare(): Promise<AssetState> {
  if (pending) return pending
  pending = Promise.all([stands, turf, squad].map(decode)).then(() => {
    prepared = true
    return 'ready' as const
  }, () => {
    pending = undefined
    return 'fallback' as const
  })
  return pending
}

export function warmPitch() {
  if (typeof Image !== 'undefined' && Image.prototype.decode) void prepare()
}

export function usePitchAssets() {
  const [state, setState] = useState<AssetState>(() =>
    prepared || typeof Image === 'undefined' || !Image.prototype.decode ? 'ready' : 'pending',
  )
  useEffect(() => {
    if (state !== 'pending') return
    let active = true
    void prepare().then(result => {
      if (active) setState(result)
    })
    return () => { active = false }
  }, [state])
  return state
}
