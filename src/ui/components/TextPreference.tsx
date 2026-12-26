import { useState } from 'react'
import { loadLargeText, saveLargeText } from '../../platform'

export function TextPreference() {
  const [large, setLarge] = useState(loadLargeText)
  return (
    <button type="button" className="btn-secondary mb-3 w-full" aria-pressed={large}
      onClick={() => {
        document.documentElement.dataset.textSize = large ? 'normal' : 'large'
        saveLargeText(!large)
        setLarge(!large)
      }}>
      大字体 · {large ? '已开启' : '已关闭'}
    </button>
  )
}
