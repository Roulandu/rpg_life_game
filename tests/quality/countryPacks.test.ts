import { expect, it } from 'vitest'
import { COUNTRY_PACKS } from '../../src/world'
import { countryIssues } from '../../scripts/quality/countryPacks'

it('十五国完整数据通过分国校验', () => {
  expect(countryIssues(COUNTRY_PACKS)).toEqual([])
})

it('单独中文或英文撞名、近似真实队名都被拒绝', () => {
  const packs = structuredClone(COUNTRY_PACKS)
  const clubs = packs.find(p => p.code === 'ESP')!.clubs
  clubs[1].nameZh = clubs[0].nameZh
  clubs[3].nameEn = ' ' + clubs[2].nameEn.toUpperCase()
  clubs[4].nameEn = 'Atletico de Madriz'
  clubs[5].nameZh = '皇家马德里'
  const result = countryIssues(packs).join('\n')
  for (const text of ['中文队名重复', '英文队名重复', 'Atletico de Madriz', '皇家马德里']) {
    expect(result).toContain(text)
  }
})

it('拒绝损坏的城市、队数、国家、姓名池和升降级配置', () => {
  const packs = structuredClone(COUNTRY_PACKS)
  const p = packs.find(pack => pack.code === 'JPN')!
  p.clubs.pop()
  p.clubs[0].city = '伦敦'
  p.leagues[0].relegationSlots = 0
  p.namePools[p.nameZh].last = []
  packs.pop()
  const result = countryIssues(packs).join('\n')
  for (const text of ['缺少国家包', '城市', '20 队', '升降级', '姓名池']) expect(result).toContain(text)
})