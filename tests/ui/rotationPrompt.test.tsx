import {it,expect,vi} from 'vitest'
import {fireEvent,screen} from '@testing-library/react'
import {generateWorld} from '../../src/world'
import {starterOptions,TEST_NOW} from '../fixtures/career'
import {AdvanceAction} from '../../src/ui/screens/dashboard/AdvanceAction'
import {renderWithRouter} from './renderScreen'

it('继续生涯之前可以先加试，不误推一轮',()=>{
  const world=generateWorld(starterOptions({position:'GK'}),TEST_NOW)
  world.office!.pitch={mode:'manual',club:world.clubId,trial:{path:[],success:true,scored:false,line:'扑救'},
    memories:[{match:'game',season:world.season,club:world.clubId,minute:63,line:'扑救',response:'',reaction:'retry'}]}
  const p=world.players[world.playerId]
  for(const k of Object.keys(p.attributes) as (keyof typeof p.attributes)[])p.attributes[k]=10
  const forward=vi.fn()
  renderWithRouter(<AdvanceAction world={world} busy={false} daysToMatch={5} eventCount={0}
    totalMoments={0} resolvedMoments={0} pendingMatch={false} onPlan={vi.fn()} onAdvanceDay={vi.fn()} onFastForward={forward}/>)
  const drill=screen.getByRole('button',{name:/参加加试/})
  expect(drill.compareDocumentPosition(screen.getByText('继续我的生涯')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(drill)
  expect(screen.getByLabelText('三路跑位图')).toBeVisible()
  expect(forward).not.toHaveBeenCalled()
})
