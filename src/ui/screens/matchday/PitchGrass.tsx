import { useId } from 'react'
import stands from './grandstand.webp'

export function PitchGrass({ near = false,horizon }: { near?: boolean;horizon?:number }) {
  const id = useId().replace(/:/g,'')
  const start = horizon ?? (near ? 39 : 65)
  const bands = [0,1,2,3,4,5,6]
  return <g aria-hidden="true">
    <defs>
      <linearGradient id={id + 'turf'} x1="0" y1="0" x2=".14" y2="1">
        <stop stopColor="#9fd576"/><stop offset=".24" stopColor="#3caf72"/>
        <stop offset=".74" stopColor="#097456"/><stop offset="1" stopColor="#064744"/>
      </linearGradient>
      <linearGradient id={id + 'sun'} x1="0" y1="0" x2="1" y2=".45">
        <stop stopColor="#f6fff1" stopOpacity=".48"/><stop offset=".68" stopColor="#e9ff68" stopOpacity="0"/>
      </linearGradient>
      <pattern width="39" height="26" id={id + 'grass'} patternUnits="userSpaceOnUse">
        <path d="M3 6l4 -2M12 17h6M9 21h3M22 9h6M19 7l3 1M34 22h4" stroke="#dcffaf" strokeWidth="1.25" opacity=".26"/>
        <path d="M30 3h5M1 12h7M20 22h4M11 4h2" stroke="#082e3a" opacity=".23"/>
      </pattern>
    </defs>
    <rect width="500" height="310" fill="#0a2342"/>
    <image href={stands} width="500" height={start} preserveAspectRatio="xMidYMid slice"/>
    <rect y={start} width="500" height="280" fill={'url(#' + id + 'turf)'}/>
    {bands.map(i => <path key={i} fill="#0d554f" opacity=".19"
      d={'M' + (58+i*58) + ' ' + start + 'h29L' + (250+(i-3)*167+15) + ' 310h-84Z'}/>)}
    <path d="M0 298L500 162V310H0Z" fill="#031935" opacity=".19"/>
    <rect y={start} width="500" height="270" fill={'url(#'+id+'grass)'}/>
    <rect width="500" height="310" fill={'url(#'+id+'sun)'}/>
    <path d={'M0 ' + (start-8) + 'H500'} stroke="#101b37" strokeWidth="13"/>
    <path d={'M0 ' + (start-8) + 'H500'} stroke="#a5eeff" strokeWidth="4" strokeDasharray="34 3 9 3 6 22" opacity=".86"/>
    <path d="M0 0H166L0 187ZM187 0H215L0 220V207Z" fill="#fbffd3" opacity=".12"/>
  </g>
}
