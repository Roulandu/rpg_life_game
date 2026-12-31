function Eye({side,focus}:{side:number;focus:boolean}) {
  return <g transform={'scale('+side+' 1)'}>
    <path d="M3 1Q8 -2 15 -3L12 3Q6 5 3 1" fill="#fffcf0" strokeWidth="1.3"/>
    <ellipse cx={focus?6:9} cy={focus?2:.3} rx="2.6" ry="3" fill="#14284b" stroke="none"/>
    <circle cx={focus?6:9} cy="0" r=".85" fill="#fff" stroke="none"/>
    <path d="M2 -2L16 -8L13 -4L4 0Z" fill="#0c1321" strokeWidth=".7"/>
    <path d="M12 5L17 2M13 7L16 5" stroke="#9c4741" strokeWidth=".9"/>
  </g>
}

export function StrikerFace({hit,turn}:{hit:boolean;turn:number}) {
  return <g aria-label={hit?'射手发力':'射手观察'} transform={'translate(244 '+(40+turn*4)+') rotate('+(-10+turn*5)+')'} stroke="#07152b" strokeWidth="2.4">
    <path d="M-18 -16L17 -15L21 -3L17 11L6 21L0 23L-7 20L-18 9Z" fill="#ffcc97"/>
    <path d="M-19 -4L-13 1L-11 13L0 22L-7 20L-18 9ZM4 5L17 2L17 -7L5 -4Z" fill="#da765c" stroke="none"/>
    <path d="M-17 4L-25 -3L-21 7L-17 9M17 4L24 -4L22 6L17 9" fill="#ffac72"/>
    <Eye side={-1} focus={hit}/><Eye side={1} focus={hit}/>
    <path d="M0 2L-2 9L1 9" strokeWidth="1.2" fill="none"/>
    <path d={hit?'M-6 13Q1 10 7 12L4 18H-4Z':'M-5 14Q0 12 6 13'} fill={hit?'white':'none'} strokeWidth="1.6"/>
    <path d="M-19 0L-33 -10L-25 -11L-33 -23L-17 -19L-21 -31L-6 -24L-3 -35L5 -28L21 -36L17 -26L31 -29L24 -19L34 -18L19 -5L17 1L13 -12L5 -7L8 -16L-5 -3L-4 -11L-14 -4L-14 -10Z" fill="#14213a"/>
    <path d="M-25 -18L-13 -15L-17 -22L-4 -14M6 -19L18 -28L12 -18L23 -21" fill="#415f80" stroke="none"/>
    <path d="M-23 -12Q-5 -17 24 -16L22 -11L-20 -7Z" fill="#e93932" strokeWidth="1"/>
    <path d="M-20 -11L-11 -12M12 -14L21 -14" stroke="#ffab68" strokeWidth="1.6"/>
    <path d="M-14 4Q-19 12 -13 10Z" fill="#d6faff" strokeWidth=".8"/>
  </g>
}
