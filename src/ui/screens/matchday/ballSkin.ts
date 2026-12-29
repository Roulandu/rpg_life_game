type V = [number, number, number]
type Brush = CanvasRenderingContext2D

// 正二十面体截角，十二块五边形和相邻六边形的缝线共享顶点。
function vertices() {
  const g = (1 + Math.sqrt(5)) / 2
  const points: V[] = []
  for (const s of [1, -1]) {
    for (const t of [g, -g]) points.push([0, s, t], [s, t, 0], [t, 0, s])
  }
  return points
}

function unit([x, y, z]: V): V {
  const r = Math.hypot(x, y, z)
  return [x / r, y / r, z / r]
}

const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cut = (a: V, b: V): V => unit([2 * a[0] + b[0], 2 * a[1] + b[1], 2 * a[2] + b[2]])
const points = vertices()
const panels = points.map(a => {
  const near = points.filter(b => Math.abs(dot(a, b) - 1.618) < 0.001)
  const ring = [near.shift()!]
  while (near.length) ring.push(near.splice(near.findIndex(p => dot(p, ring.at(-1)!) > 1), 1)[0])
  return ring.map(b => [cut(a, b), cut(b, a)])
})

function rotate([x, y, z]: V, spin: number): V {
  const s = Math.sin(spin)
  const c = Math.cos(spin)
  const u = x * c - z * s
  return [0.8 * u + 0.6 * y, 0.8 * y - 0.6 * u, z * c + x * s]
}

function patches(c: Brush, spin: number) {
  c.lineJoin = 'round'
  c.lineWidth = 0.018
  c.strokeStyle = '#565d61'
  c.fillStyle = '#15242f'
  for (const panel of panels) {
    const edges = panel.map(pair => pair.map(v => rotate(v, spin)))
    c.beginPath()
    for (const [a, b] of edges) {
      if (a[2] + b[2] < 0) continue
      c.moveTo(a[0], a[1])
      c.lineTo(b[0], b[1])
    }
    c.stroke()
    if (edges.reduce((sum, [a]) => sum + a[2], 0) < 0) continue
    c.beginPath()
    for (const [[x, y]] of edges) c.lineTo(x, y)
    c.closePath()
    c.fill()
    c.stroke()
  }
}

export function ballSkin(c: Brush, spin: number) {
  c.beginPath()
  c.arc(0, 0, 1, 0, Math.PI * 2)
  c.clip()
  c.fillStyle = '#f6f5e8'
  c.fillRect(-1, -1, 2, 2)
  patches(c, spin)
  const light = c.createRadialGradient(-0.36, -0.6, 0.02, -0.1, -0.17, 1.22)
  light.addColorStop(0, 'rgba(255,255,255,0.77)')
  light.addColorStop(0.32, 'rgba(255,255,255,0.02)')
  light.addColorStop(0.84, 'rgba(0,12,24,0.68)')
  light.addColorStop(1, 'rgba(106,135,94,0.42)')
  c.fillStyle = light
  c.fillRect(-1, -1, 2, 2)
}
