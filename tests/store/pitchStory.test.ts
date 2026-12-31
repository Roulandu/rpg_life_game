import { expect, it } from 'vitest'
import { academyPreview } from '../../src/store/academy'
import { useGameStore } from '../../src/store'
import { academyTrial, sequenceView, talentChoices, type KeyMoment } from '../../src/domain'
import { loadWorld } from '../../src/db'
import { starterOptions } from '../fixtures/career'

function play(m: KeyMoment) {
  while (sequenceView(m)!.stage !== 'done') m.sequence!.push(sequenceView(m)!.options[0].id + '@0,0')
  return m.sequence!
}

it('签约保留决选动作和搭档，战术选择与手操偏好读档一致', async () => {
  const options = starterOptions({ gift: talentChoices(68)[0] })
  const { trial, offers } = academyPreview(options)
  const paths = [play(academyTrial(0, 'burst', false)), play(trial)]
  const state = useGameStore.getState
  await state().createCareer({ ...options, clubId: offers[2].id }, paths)
  const story = state().world!.office!.pitch!
  expect(story?.trial?.path).toEqual(paths[1])
  expect(story.mode).toBe('manual')
  expect(story.partner).toBeTruthy()
  expect(await state().actOnCareer({ type: 'gamePlan', route: 'link' })).toBe(true)
  expect((await loadWorld(state().saveId!))!.office!.pitch!.route).toBe('link')
})
