import { expect, it } from 'vitest'
import { academyTrial, sequenceView, talentChoices } from '../../src/domain'
import { loadWorld } from '../../src/db'
import { academyPreview, useGameStore } from '../../src/store'
import { testOptions } from '../fixtures/career'

function miss(turn: number) {
  const m = turn ? academyPreview(testOptions({ seed: 68, gift: talentChoices(68)[0] })).trial
    : academyTrial(0, 'burst', false)
  let view = sequenceView(m)!
  while (view.stage !== 'done') {
    m.sequence!.push(view.options[0].id + '@0,0')
    view = sequenceView(m)!
  }
  expect(view.last!.success).toBe(false)
  return m.sequence!
}

it('落选仍有三档邀约，签约后保留对手和绝技，不记正式战绩', async () => {
  const options = testOptions({ seed: 68, gift: talentChoices(68)[0] })
  const { offers, rival } = academyPreview(options)
  expect(offers.map(c => c.tier)).toEqual([1, 2, 2])
  expect(offers[1].strength.overall).toBeGreaterThan(offers[2].strength.overall)
  const state = useGameStore.getState
  const paths = [miss(0), miss(1)]
  for (const club of offers) {
    await state().createCareer({ ...options, clubId: club.id }, paths)
    const w = (await loadWorld(state().saveId!))!
    expect(w.office!.rival).toEqual(rival)
    expect(w.weekPlan.specialization).toBeTruthy()
    expect(w.lastMatch).toBeNull()
    expect(w.clubId).toBe(club.id)
  }
  const previous = state().saveId
  await expect(state().createCareer({ ...options, clubId: offers[0].id }, [[]])).rejects.toThrow(/试训/)
  expect(state().saveId).toBe(previous)
})

it('门将决选从防守开始，真实宿敌参与判定', () => {
  const { trial, rival } = academyPreview(testOptions({ position: 'GK' }))
  expect(trial.duel?.field?.role).toBe('GK')
  expect(sequenceView(trial)?.stage).toBe('defend')
  expect(rival.wins + rival.losses + rival.draws).toBe(0)
})
