import { NetworkFields } from './NetworkFields'
import { NarrativeBudgetFields } from './NarrativeBudgetFields'
import { SamplingFields } from './SamplingFields'
import type { GameSettings } from './types'

export function TuningFields({ settings }: { settings: GameSettings }) {
  return (
    <>
      <NetworkFields settings={settings} />
      <SamplingFields settings={settings} />
      <NarrativeBudgetFields settings={settings} />
    </>
  )
}
