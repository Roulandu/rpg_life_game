/** 门后相机，600×250 逻辑像素。时间为慢放秒数，不改变比赛时钟。 */
export function netFrame(t: number, side: number, shot = '') {
  const high = shot === 'topCorner' || shot === 'curl'
  const chip = ['chip', 'chipKeeper', 'panenka'].includes(shot)
  const flight = Math.min(t / 0.76, 1)
  const after = Math.max(0, t - 0.76)
  const depth = Math.sin(after * 15) * Math.exp(-after * 4.1) * 0.31
  const rebound = Math.min(after * 2.25, 1)
  const metres = 0.99 + 11 * (1 - flight) - depth + rebound * 0.42
  const scale = 420 / metres
  const height = 0.12 + flight * 0.2 + 4.905 * (chip ? 0.94 : 0.47) ** 2 * flight * (1 - flight)
  const drop = Math.min(0.21, 2.3 * after ** 2)
  const lift = Math.max(0, 0.045 * Math.sin((after - 0.302) * 15)) * Math.exp(-after * 2)
  const arc = high ? flight ** 2 * Math.max(0, 1 - rebound ** 2) : 0
  const x = side * (high ? 99 * flight ** 2 : 0) + 300 + side * scale * (0.13 + (1 - flight) * 2.6 + rebound * 0.1)
  const y = 115 - 53 * arc + scale * (0.32 - height + drop - lift)
  const radius = 0.11 * scale
  return { t, x, y, depth, radius, ground: 115 + scale * 0.32, side, high }
}

type Frame = ReturnType<typeof netFrame>

export function netPoint(x: number, y: number, f: Frame) {
  const dx = x - (300 + f.side * (f.high ? 154 : 55))
  const dy = y - (f.high ? 62 : 115)
  const distance = Math.hypot(dx, dy)
  const a = Math.max(0, f.t - 0.76 - distance / 1440)
  const ripple = Math.sin(a * 15) * Math.exp(-a * 4.1 - distance * distance / 15300)
  const stretch = 0.72 * ripple
  return { x: x + dx * stretch, y: y + dy * stretch }
}

export function paintNet(c: CanvasRenderingContext2D, f: Frame) {
  c.beginPath()
  for (let x = -12; x <= 630; x += 39) cord(c, f, x, 0, 265)
  for (let y = -5; y <= 270; y += 39) cord(c, f, y, 1, 615)
  c.strokeStyle = 'rgba(4,19,26,0.35)'
  c.lineWidth = 2.15
  c.stroke()
  c.strokeStyle = 'rgba(254,255,245,0.79)'
  c.lineWidth = 1.25
  c.stroke()
}

function cord(c: CanvasRenderingContext2D, f: Frame, fixed: number, axis: number, length: number) {
  for (let i = -7; i < length; i += 9) {
    const point = axis ? netPoint(i, fixed, f) : netPoint(fixed, i, f)
    if (i === -7) c.moveTo(point.x, point.y)
    else c.lineTo(point.x, point.y)
  }
}
