type Props={x:number;y:number;r?:number;spin:number;label?:string}

export function FieldBall({x,y,r=11,spin,label}:Props){
  return <><circle aria-label={label} cx={x} cy={y} r={r} fill="#fff" stroke="#091934" strokeWidth="2.5"/>
    <g transform={'translate('+x+' '+y+') scale('+r/12+')'}>
    <path d="M-12 1Q-4 14 11 3Q5 17 -7 10Z" fill="#95bcd6"/>
    <g fill="#102338" data-spin="" transform={'rotate('+spin+')'}>
      <path d="M-5 -2L0 -5L5 -2L3 4H-3ZM-10 -7L-7 -9L-2 -11L-4 -8ZM7 -9L11 -4L10 0L7 -3ZM-11 2L-7 3L-6 9L-9 8ZM3 10L6 6L10 6L7 10Z"/>
      <path d="M0 -4L-4 -9M4 -2L9 -4M3 3L7 8M-3 3L-9 4" fill="none" stroke="#102338" strokeWidth="1.2"/>
    </g>
    <path d="M-9 -4Q-5 -10 1 -9" stroke="white" opacity=".7" fill="none" strokeWidth="2"/>
  </g></>
}
