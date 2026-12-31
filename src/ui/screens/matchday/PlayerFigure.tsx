export type Pose = {
  x: number; y: number; shirt: number; angle: number; stride: number; kick: number
  rival: boolean; color?: string; keeper?: boolean; slot?: number
}

const ink = '#07192e'
const skin = '#ffc693'

function Boot({ p, side }: { p: Pose; side: number }) {
  const stride = side * p.stride
  const strike = side > 0 ? p.kick : 0
  const hip = side * 5
  const thigh = side * -13 - stride * 21 - strike * 40
  const shin = side * 12 + stride * 43 - strike * 36
  const foot = -thigh * .38 + side * 12
  return <g transform={'translate(' + hip + ' -31) rotate(' + thigh + ')'}>
    <path d="M-5 0H5L4 14L1 19L-4 16Z" fill={skin}/>
    <path d="M-5 1L-3 15L3 17L1 9L5 5Z" stroke="none" fill="#c76e4c"/>
    <g data-limb={side === 1 ? 'shin-right' : 'shin-left'} transform={'translate(0 15) rotate(' + shin + ')'}>
      <path d="M-3 0H4L4 6L2 14H-2L-4 6Z" fill="#f6faf4"/>
      <path d="M-3 2H4M-2 5H3" stroke={ink} strokeWidth="1.3"/>
      <path d="M-3 6L1 14H-2Z" fill="#87a5c4" stroke="none"/>
      <g transform={'translate(0 13) rotate(' + foot + ') scale(' + side + ' 1)'}>
        <path d="M-3 0H2L10 3V5L-3 4Z" fill={p.rival ? '#ff9561' : '#e6ff38'}/>
        <path d="M2 2L5 3M-1 5V6M7 5V6"/>
      </g>
    </g>
    <path d="M-6 -3H6L7 9L-5 10Z" fill="#152847"/>
    <path d="M-5 7H5" stroke="white" strokeWidth="1.5"/>
  </g>
}

function Arm({ side, p }: { side: number; p: Pose }) {
  const drive = p.stride * 32 * side
  const extend = Math.min(1, Math.abs(p.angle) / 48)
  const lift = 28 + p.kick * 28 + extend * 68
  return <g transform={'translate(' + side * 11 + ' -54) scale(' + side + ' 1) rotate(' + (-lift + drive) + ')'}>
    <path d="M-3 0H4L3 14L-2 15Z" fill={skin} />
    <g transform={'translate(0 13) rotate(' + (-46 + drive + extend * 41) + ')'}>
      <path d="M-2 -2L3 -1L2 8L0 11L-2 9Z" fill={skin}/>
      <path d="M-2 8L2 8L4 12L1 15L-3 13Z" fill={p.keeper ? 'white' : skin}/>
      <path d="M-2 8H2" stroke="#fff" strokeWidth="2"/>
    </g>
  </g>
}

function Head({ front, shirt }: { front: boolean; shirt: number }) {
  const hair = shirt % 3 === 1 ? '#874a2c' : '#102238'
  return <g transform="translate(0 -66)">
    <path d="M-4 4L-5 10L0 13L5 10L4 4Z" fill="#dd875a"/>
    <path d="M-7 -4L-6 4L-1 8L4 6L7 0L5 -6Z" fill={skin}/>
    {!front && <path d="M-7 -2H7L5 5L2 4L1 7L-5 5Z" fill={hair} />}
    <path d="M-7 1L-10 -6L-6 -5L-6 -10L-3 -8L3 -11L2 -8L9 -9L7 -5L10 -3L6 1L4 -3L0 -1L1 -4L-5 -2L-5 2Z" fill={hair}/>
    <path d="M-5 -6L-1 -5L4 -7" fill="none" stroke="#67809a" strokeWidth="1"/>
    {front && <path d="M-5 0L-1 1M1 1L5 0M-1 5H2" fill="none"/>}
  </g>
}

function Jersey({ p }: { p: Pose }) {
  const kit = p.color ?? (p.rival ? '#f8383f' : '#18cddd')
  const size = p.rival ? 11 : 16
  return <>
    <path d="M-6 -59L-13 -57L-21 -49L-15 -43L-11 -46L-9 -37L-11 -31L0 -29L11 -31L9 -36L11 -46L16 -43L21 -50L13 -57L6 -59L0 -56Z"
      fill={kit}/>
    <path d="M-10 -49L-4 -36L6 -38L-3 -34L11 -32L-11 -31L-9 -38Z" fill={ink} opacity=".47" stroke="none"/>
    <path d="M-19 -50L-13 -55L-7 -56M7 -56L13 -55L19 -50M-6 -58L0 -55L6 -58" fill="none" stroke="white" strokeWidth="1.7"/>
    <path d="M-19 -47L-15 -44M19 -47L15 -44" stroke={ink} strokeWidth="2"/>
    <text textAnchor="middle" y="-36" fill="white" stroke={ink} strokeWidth="3" paintOrder="stroke"
      fontSize={size} fontWeight="1000" fontFamily="Arial, sans-serif">{p.shirt}</text>
    {p.rival && <path d="M4 -53H9L8 -49L6 -48L4 -49Z" fill="#ffda49" strokeWidth="1"/>}
  </>
}

export function Athlete({ pose: p }: { pose: Pose }) {
  const scale = .49 + p.y / 357
  const twist = p.kick * 15 + p.stride * 5
  const hop = (Math.abs(p.stride) * 2 + p.kick * 3)
  const label = p.rival ? '对方 ' + p.shirt + ' 号 · 正面' : '本方 ' + p.shirt + ' 号 · 背面'
  return <g aria-label={label} transform={'translate(' + p.x + ' ' + p.y + ') scale(' + scale + ')'}>
    <ellipse rx="24" ry="5" fill="#021e25" opacity=".35"/>
    <path d="M-12 0L-39 11L-25 13L11 3Z" fill="#062733" opacity=".25"/>
    <g stroke={ink} strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round"
      transform={'translate(0 ' + -hop + ') rotate(' + p.angle + ' 0 -14)'}>
      <Boot p={p} side={-1}/><Boot p={p} side={1}/>
      <path d="M-10 -34H10L11 -28H-11Z" fill="#152847"/>
      <g transform={'rotate(' + twist + ' 0 -30)'}>
        <Arm p={p} side={-1}/><Arm p={p} side={1}/>
        <Jersey p={p}/><Head front={p.rival} shirt={p.shirt}/>
      </g>
    </g>
  </g>
}
