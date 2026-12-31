import {useKit} from './ReadPlay'

type Props={tx:number;ty:number;t:number}

export function ClosingBlock({tx,ty,t}:Props){
  const {opponent}=useKit()
  const side=tx>250?1:-1
  const start=Math.min(1,Math.max(0,(t-.29)/.53))
  const reach=1-(1-start)**2
  const x=tx+side*173*(1-reach)
  const plant=ty+7-12*Math.sin(reach*Math.PI)
  return <g aria-label="防守人伸腿封堵">
    <g transform={'translate('+x+' '+plant+') scale('+side+' 1)'} stroke="#08172e" strokeWidth="3" strokeLinejoin="round">
      <ellipse cx="35" cy="9" rx="52" ry="6" fill="#101e35" opacity=".35"/>
      <g transform={'rotate('+(-37*(1-reach))+' 39 -44)'}>
        <path d="M30 -47L27 -27L2 -14L7 -4L38 -19L51 -43Z" fill="#f1a372"/>
        <path d="M23 -25L28 -12L9 -4L3 -15Z" fill="white"/>
        <path d="M3 -16L12 -5L-4 0L-11 -6Z" fill="#ff662f"/>
      </g>
      <path d="M44 -39L62 -18L85 -7L82 2L51 -6L29 -34Z" fill="white"/>
      <path d="M82 -12L91 -2L88 6H72L76 -7Z" fill="#ff683c"/>
      <path d="M25 -52L53 -55L63 -32L49 -24L40 -34L36 -26L20 -31Z" fill="#122846"/>
      <path d="M23 -79L-5 -62L-19 -79L-25 -75L-11 -49L29 -62M51 -79L79 -62L101 -67L103 -57L78 -51L49 -62" fill="#f6b47c"/>
      <path d="M4 -74L25 -92L46 -94L71 -77L59 -60L52 -64L55 -45L22 -45L18 -64L13 -59Z" fill={opponent}/>
      <path d="M15 -81L33 -53L58 -81" fill="none" stroke="#fff" strokeWidth="5"/>
      <path d="M17 -112L43 -116L46 -100L37 -87L24 -86L16 -99Z" fill="#e9a574"/>
      <path d="M14 -101L6 -117L17 -114L14 -125L27 -119L34 -127L47 -119L53 -108L43 -97L38 -110L24 -104L22 -110Z" fill="#172443"/>
      <path d="M17 -99L24 -97M30 -99L38 -102M25 -91L32 -92" fill="none"/>
    </g>
    {t>=.8 && <g transform={'translate('+tx+' '+ty+')'} stroke="#faff78" fill="none" strokeWidth="5">
      <path d="M-10 -15L-24 -37M5 18L15 40M-15 7L-40 17M16 4L36 9"/>
      <circle r="18" opacity=".55"/>
    </g>}
  </g>
}

export function MissTag({early,loose}:{early:boolean;loose?:boolean}){
  const rushed=loose?'抢早 · 扑出脱手':'没踢准 · 球擦偏'
  return <g transform="translate(154 7)">
    <path d="M8 0H212L204 36H0Z" fill="#ffac6c" stroke="#07192b" strokeWidth="3"/>
    <text x="106" y="26" textAnchor="middle" fill="#07192b" fontSize="22" fontWeight="900">{early?rushed:'封堵 · 球被挡回'}</text>
  </g>
}
