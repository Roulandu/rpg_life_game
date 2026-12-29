import { memo, useId } from 'react'

function PenaltyArea({ side, mesh }: { side: 'home' | 'away'; mesh: string }) {
  return (
    <g transform={side === 'away' ? 'translate(105 0) scale(-1 1)' : undefined}>
      <rect data-testid={`pitch-box-${side}`} x="0" y="13.84" width="16.5" height="40.32" />
      <rect data-testid={`pitch-six-${side}`} x="0" y="24.84" width="5.5" height="18.32" />
      <circle data-testid={`pitch-spot-${side}`} cx="11" cy="34" r=".38" fill="white" />
      <path d="M16.5 26.69 A9.15 9.15 0 0 1 16.5 41.31" />
      <path data-testid="pitch-corner" d="M0 1 A1 1 0 0 0 1 0" />
      <path data-testid="pitch-corner" d="M0 67 A1 1 0 0 1 1 68" />
      <path d="M0 0v-2.5m0 70.5v-2.5" strokeWidth=".22" />
      <path d="M0 -2.5l1.4 .45L0 -1.6 M0 65.5l1.4 .45L0 66.4" fill="#ffc134" stroke="none" />
      <g data-testid={`pitch-goal-${side}`} data-net={side}>
        <path d="M0 30.34h-3.5l-.8 9.3 4.3-1.98" fill="#102512" stroke="none" opacity=".5" />
        <path d="M0 27.9l-2.7 .5-.8 9.26H0Z" fill={`url(#${mesh})`} stroke="#adbdc6" strokeWidth=".21" />
        <path d="M0 30.34v-2.44h-2.7v7.32H0v2.44M0 27.9v7.32" stroke="white" strokeWidth=".49" />
      </g>
    </g>
  )
}

export const PitchSvg = memo(function PitchSvg() {
  const mesh = useId()
  return (
    <svg data-testid="pitch-svg" viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true"
      className="absolute inset-0 h-full w-full overflow-visible" fill="none" stroke="#f6fff1" strokeWidth=".26">
      <defs>
        <pattern id={mesh} width=".72" height=".72" patternUnits="userSpaceOnUse">
          <path d="M0 .72V0H.72" stroke="#f5fbff" strokeWidth=".19" />
        </pattern>
      </defs>
      <rect width="105" height="68" />
      <path d="M52.5 0v68" />
      <circle data-testid="pitch-center-circle" cx="52.5" cy="34" r="9.15" />
      <circle cx="52.5" cy="34" r=".38" fill="white" />
      <PenaltyArea side="home" mesh={mesh} />
      <PenaltyArea side="away" mesh={mesh} />
    </svg>
  )
})
