import england from '../../data/denylist/england.json'
import regions from '../../data/denylist/regions.json'
import catalog from '../../data/countries/regions.json'
import englishPack from '../../data/countries/england.json'
import { foreignDivision, leagueRules, nationalPools, nations } from '../../src/domain'
import { STARTING_CLUBS, type CountryPack } from '../../src/world'

function normalize(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '')
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0]
    previous[0] = i
    for (let j = 1; j <= b.length; j += 1) {
      const temp = previous[j]
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      diagonal = temp
    }
  }
  return previous[b.length]
}

const names: Record<string, string[]> = regions
const denied = [...england.clubs, ...Object.values(names).flat()].map(normalize)
const cities = new Map(catalog.profiles.map(p => [p.code, new Set(p.cities)]))
cities.set('ENG', new Set(englishPack.clubs.map(c => c.city)))

function tooClose(key: string, target: string) {
  if (key === target) return true
  if (Math.abs(key.length - target.length) > 1) return false
  const min = /[\u4e00-\u9fff]/.test(target) ? 5 : 12
  return Math.min(key.length, target.length) >= min && levenshtein(key, target) <= 1
}

function checkName(value: string, language: string, seen: Set<string>, issues: string[]) {
  const key = normalize(value)
  if (!key || seen.has(key)) issues.push(language + '队名重复或为空 ' + value)
  seen.add(key)
  if (denied.some(target => tooClose(key, target))) issues.push('俱乐部名与真实球队相同或过于接近 ' + value)
}

function checkLeague(p: CountryPack, tier: number, issues: string[]) {
  const league = p.leagues.find(l => l.tier === tier)
  const clubs = p.clubs.filter(c => c.tier === tier)
  const id = 'league:' + p.code + ':' + tier
  if (league?.id !== id || clubs.length !== 20) issues.push(id + ' 应有 20 队并使用本国联赛标识')
  const { movement } = leagueRules(p.code)
  if (league?.promotionSlots !== (tier === 2 ? movement : 0) ||
      league?.relegationSlots !== (tier === 1 ? movement : 0)) issues.push(id + ' 升降级名额错误')
  const teams = new Map(foreignDivision(p.code, tier).map(t => [t.id, t]))
  for (const club of clubs) {
    const team = teams.get(club.id)
    if (team?.name !== club.nameZh || team?.strength !== club.reputation) issues.push('背景球队不一致 ' + club.id)
    if (!cities.get(p.code)?.has(club.city)) issues.push('城市不属于该国 ' + club.id)
  }
}

function checkCountry(p: CountryPack, issues: string[]) {
  if (!names[p.code]?.length) issues.push('缺少禁用名单 ' + p.code)
  if (p.leagues.length !== 2) issues.push('联赛级数错误 ' + p.code)
  const pool = p.namePools[p.nameZh]
  if (!pool?.first.length || !pool.last.length || p.nationalityWeights.some(w => !nationalPools[w.value])) {
    issues.push('姓名池缺失 ' + p.code)
  }
  const starts = STARTING_CLUBS.filter(c => c.country === p.nameZh)
  const matches = starts.every(s => p.clubs.some(c => c.tier === 2 && c.id === s.id && c.nameZh === s.name))
  if (!matches || new Set(starts.map(s => s.id)).size !== 3) issues.push('次级开局错误 ' + p.code)
  for (const tier of [1, 2]) checkLeague(p, tier, issues)
}

export function countryIssues(packs: CountryPack[]) {
  const issues: string[] = []
  const zh = new Set<string>()
  const en = new Set<string>()
  if (packs.length !== nations.length) issues.push('国家包数量错误')
  for (const nation of nations) {
    const pack = packs.find(p => p.code === nation.code && p.nameZh === nation.nameZh)
    if (!pack) {
      issues.push('缺少国家包 ' + nation.code)
      continue
    }
    checkCountry(pack, issues)
    for (const c of pack.clubs) {
      checkName(c.nameZh, '中文', zh, issues)
      checkName(c.nameEn, '英文', en, issues)
    }
  }
  return issues
}