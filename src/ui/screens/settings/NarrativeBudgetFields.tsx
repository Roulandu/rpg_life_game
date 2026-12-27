import { useGameStore } from '../../../store'
import type { GameSettings } from './types'

/** 流式叙事与费用预算：预算 0 或留空表示不限，达到后周报与对话改走离线模板。 */
export function NarrativeBudgetFields({ settings }: { settings: GameSettings }) {
  const updateSettings = useGameStore((state) => state.updateSettings)
  const spent = useGameStore((state) => state.world?.aiUsage?.costUsd ?? 0)
  const budget = settings.aiBudgetUsd ?? 0
  const reached = budget > 0 && spent >= budget
  return (
    <>
      <label className="flex items-center justify-between gap-2 text-[11px] text-muted">
        <span>
          <input
            type="checkbox"
            className="mr-2 h-4 w-4 accent-teal"
            checked={settings.streamNarrative === true}
            onChange={(event) => updateSettings({ streamNarrative: event.target.checked })}
          />
          周报流式显示（逐段出现，可随时取消）
        </span>
      </label>
      <div>
        <label className="label" htmlFor="ai-budget">
          费用预算（美元，0 为不限）
        </label>
        <input
          id="ai-budget"
          className="input"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={budget || ''}
          placeholder="0"
          onChange={(event) => {
            const value = Number(event.target.value)
            updateSettings({ aiBudgetUsd: Number.isFinite(value) && value > 0 ? value : 0 })
          }}
        />
        <p className={`mt-1 text-[10px] leading-relaxed ${reached ? 'text-danger' : 'text-dim'}`}>
          本档累计 {spent.toFixed(4)} 美元。
          {reached ? ' 已达预算：AI 叙事与对话改用离线模板，调高预算或清零用量可恢复。' : ' 达到预算后自动改走离线模板，不再请求模型。'}
        </p>
      </div>
    </>
  )
}
