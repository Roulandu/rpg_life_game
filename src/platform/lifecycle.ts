import { App } from '@capacitor/app'
import { isNativePlatform } from './native'

export function watchBackground(onBackground: () => void): () => void {
  if (!isNativePlatform()) {
    const change = () => {
      if (document.visibilityState === 'hidden') onBackground()
    }
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
  }

  let disposed = false
  const pending = App.addListener('appStateChange', state => {
    if (!disposed && !state.isActive) onBackground()
  }).catch(() => undefined)
  return () => {
    disposed = true
    void pending.then(handle => handle?.remove()).catch(() => {})
  }
}
