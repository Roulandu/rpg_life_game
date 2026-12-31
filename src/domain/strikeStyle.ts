import type { KeyMoment, KeyMomentOption } from './matchTypes'

const styles = {
  dip: { title:'电梯球', zone:'上角', y:11, min:86, max:95, start:39, end:69, hint:'重心刚偏时抽射' },
  power: { title:'爆射', zone:'两侧', y:16, min:86, max:96, start:6, end:45, hint:'抢在侧扑前发力' },
  lowCorner: { title:'贴地推射', zone:'下角', y:23, min:54, max:69, start:59, end:100, hint:'等他倒地，推另一边' },
  curl: { title:'外旋弧线', zone:'上角', y:12, min:60, max:74, start:36, end:75, hint:'重心偏移时兜向远端' },
} as const

const kicks:Record<string,keyof typeof styles> = {
  dip:'dip',curl:'curl',lowCorner:'lowCorner',power:'power',powerLong:'power',nearPost:'power',
  topCorner:'curl', shootEarly:'power', arc:'curl',
  mv_far_post_curl:'curl',mv_knuckle_dip:'dip',mv_bottom_corner:'lowCorner',mv_long_range_thunder:'power',
}

export function specialKick(o: KeyMomentOption) {
  if (Object.hasOwn(kicks,o.id)) return kicks[o.id]
  if (o.successBasisZh?.includes('外脚背拉弧线')) return 'curl'
  if (o.successBasisZh?.includes('电梯球')) return 'dip'
}

export function strikeStyle(m: KeyMoment,id:string) {
  const key = id.split('@')[0].split(':').at(-1)!
  const name = key==='masterShot' ? m.duel?.field?.style?.move ?? '' : key
  if (Object.hasOwn(kicks,name)) return styles[kicks[name]]
}

type Aim = { x:number; y:number; timing:number; power:number }

export function techniqueMiss(s: NonNullable<ReturnType<typeof strikeStyle>>, a:Aim) {
  if (a.power<s.min) return '发力不足，门将接稳'
  if (a.power>s.max) return '发力过猛，越过横梁'
  if (a.timing<s.start) return '抢得太早，没吃准部位'
  if (a.timing>s.end) return '起脚太迟，角度被封'
  if (Math.abs(a.x-50)<7 || Math.abs(a.y-s.y)>4) return '没压到' + s.zone + '，被门将封住'
}
