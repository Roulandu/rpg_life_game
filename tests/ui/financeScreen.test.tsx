import { expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { showFootballScreen } from './footballScreens'
import { readyWorld } from '../fixtures/matchday'

function shows(label: string) {
  showFootballScreen('finance')
  expect(screen.getByText(new RegExp(label))).toBeVisible()
}

it('足球收入展示可用余额', () => shows('可用余额'))
it('足球收入展示合同周薪', () => shows('合同周薪'))
it('足球收入展示每周代言', () => shows('每周代言'))
it('足球收入展示团队薪酬', () => shows('团队薪酬'))
it('足球收入展示本周待结算', () => shows('本周待结算'))
it('足球收入展示最近收支', () => shows('最近收支'))

function excludes(label: string) {
  showFootballScreen('finance')
  expect(screen.queryByText(new RegExp(label))).toBeNull()
}

it('收入信息移除生活费', () => excludes('生活费'))
it('收入信息移除年化', () => excludes('年化'))
it('收入信息移除投资', () => excludes('投资'))
it('收入信息移除持仓', () => excludes('持仓'))
it('收入信息移除资产', () => excludes('资产'))

it('只计当季生效的代言收入', () => {
  const w = readyWorld()
  w.finance.sponsorships = [
    { name: '旧约', weekly: 90000, endSeason: w.season - 1 },
    { name: '新约', weekly: 21000, endSeason: w.season },
  ]
  showFootballScreen('finance', w)
  expect(screen.getByText(/每周代言/)).toHaveTextContent('£210')
})

it('长流水只显示最近十笔', () => {
  const w = readyWorld()
  w.finance.ledger = Array.from({ length: 11 }, (_, i) => ({ ...w.finance.ledger[0], label: '记录-' + i }))
  showFootballScreen('finance', w)
  expect(screen.getAllByText(/记录-/)).toHaveLength(10)
  expect(screen.queryByText(/记录-10/)).toBeNull()
})
