import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { actionFamily, touchTarget, type KeyMoment, type KeyMomentOption } from '../../../domain'

type Point = { x: number; y: number }
type Props = { moment: KeyMoment; option: KeyMomentOption; awake: boolean; submit: (id: string) => void }

function Athlete({ x, y, rival, shirt }: Point & { rival?: boolean; shirt: number }) {
  const size = 0.42 + y / 290
  const kit = rival ? '#ed5356' : '#36d6ee'
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'}>
    <ellipse rx="18" ry="4" fill="#082634" opacity=".54" />
    <path d="M-6-22L-12-10L-20-7M5-22L12-14L10-2" stroke="#11283f" strokeWidth="8" fill="none" />
    <path d="M-15-10L-21-7M10-3H17" stroke="#f4fbfe" strokeWidth="5" />
    <path d="M-12-23L-8-39L-20-30L-28-36M8-38L16-35L21-26" stroke="#e4a173" strokeWidth="5" fill="none" />
    <path d="M-12-22L-10-35L-18-31L-22-38L-9-46L6-46L18-39L15-31L10-33L9-22Z" fill={kit} stroke="#102938" strokeWidth="1.6" />
    <circle cx="-2" cy="-52" r="8" fill="#e6a47a" />
    <path d="M-12-54L-9-63L-6-61L-1-66L0-62L10-63L6-51L1-48L-8-50Z" fill="#12263a" />
    <text x="-1" y="-28" fill="#06213a" fontSize="14" fontWeight="900" textAnchor="middle">{shirt}</text>
  </g>
}

export function Ground({ replay = false }: { replay?: boolean }) {
  return <>
    <rect width="500" height="310" fill="#102738" />
    <path d="M0 14L250 32L500 14V77H0Z" fill="#204258" />
    <path d="M0 30L250 46L500 30M0 43L250 56L500 43" stroke="#a5dcf0" strokeDasharray="2 5 7 4" strokeWidth="4" opacity=".6" />
    <rect y="65" width="500" height="245" fill="#147057" />
    {[0, 1, 2, 3].map(i => <path key={i} d={'M' + (95 + i * 90) + ' 65h45l' + (i - 1) * 72 + ' 245h-117Z'} fill="#208363" />)}
    <g fill="none" stroke="#dcfff8" strokeWidth="2" opacity=".8">
      <path d="M0 67H500M94 67L15 178H485L406 67M162 67L135 105H365L338 67M186 178Q250 219 314 178" />
      <path d="M180 67V27H320V67" strokeWidth="5" />
      <path d="M183 39H317M183 52H317M202 28V66M225 28V66M250 28V66M275 28V66M298 28V66" opacity=".45" />
    </g>
    <Athlete x={250} y={82} rival shirt={1} />
    <Athlete x={139} y={118} shirt={11} /><Athlete x={343} y={151} rival shirt={4} />
    <Athlete x={225} y={181} rival shirt={5} /><Athlete x={410} y={211} shirt={9} />
    <Athlete x={249} y={273} shirt={10} />
    <path d="M236 197H262L249 208Z" fill="#dbff50" />
    {!replay && <circle cx="270" cy="269" r="8" fill="white" stroke="#183748" strokeWidth="2" />}
  </>
}

function point(e: PointerEvent<SVGSVGElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  return { x: Math.round((e.clientX - box.left) * 100 / box.width), y: Math.round((e.clientY - box.top) * 100 / box.height) }
}

const hints = { ice: '绕开门将，瞄准球门空侧', burst: '斜切，避开正面逼抢', shield: '提前封堵对手线路', vision: '把球送到队友前方' }

export function DuelPitch({ moment, option, awake, submit }: Props) {
  const t = touchTarget(moment, option.id)
  const [cursor, move] = useState({ x: 50, y: 86 })
  const color = awake ? '#ffdb59' : '#daff52'
  function strike(p: Point) {
    if (p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100) return
    submit(option.id + '@' + p.x + ',' + p.y + (awake ? '!' : ''))
  }
  function key(e: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Enter' || e.key === ' ') return strike(cursor)
    const x = cursor.x + (e.key === 'ArrowLeft' ? -4 : e.key === 'ArrowRight' ? 4 : 0)
    const y = cursor.y + (e.key === 'ArrowUp' ? -4 : e.key === 'ArrowDown' ? 4 : 0)
    move({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) })
  }
  return <div className="mt-2">
    <p className="mb-2 text-sm font-bold">{hints[actionFamily(option.id)]}{t.boost && ' · 天赋生效'}</p>
    <svg viewBox="0 0 500 310" role="button" aria-label="瞄准目标，方向键移动，回车确认" tabIndex={0}
      className="block w-full touch-none cursor-crosshair rounded-xl focus-visible:ring-2 focus-visible:ring-teal"
      onKeyDown={key} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); move(point(e)) }}
      onPointerMove={e => { if (e.buttons) move(point(e)) }} onPointerUp={e => strike(point(e))}>
      <Ground />
      <g stroke={color} fill={color}>
        <circle cx={t.x * 5} cy={t.y * 3.1} r={t.radius * 5} fillOpacity=".22" strokeWidth="3" />
        <circle cx={t.x * 5} cy={t.y * 3.1} r="5" />
        <path d={'M270 269L' + cursor.x * 5 + ' ' + cursor.y * 3.1} strokeDasharray="6 5" strokeWidth="3" />
        <circle cx={cursor.x * 5} cy={cursor.y * 3.1} r="10" fill="none" stroke="white" strokeWidth="3" />
      </g>
    </svg>
    <p className="mt-1 text-xs leading-5 text-muted">拖动瞄准，松手出脚。也可直接点亮圈，或用方向键和回车。</p>
  </div>
}
