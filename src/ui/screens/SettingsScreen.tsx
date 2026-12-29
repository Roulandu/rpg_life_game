import { ActionLinks } from '../components/ActionLinks'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useGameStore } from '../../store'
import { TextPreference } from '../components/TextPreference'
import { PageHeader } from '../components/PageHeader'
import { AiSettingsSection } from './settings/AiSettingsSection'
import { AppearanceSection } from './settings/AppearanceSection'
import { DangerZone } from './settings/DangerZone'
import { LocalDataSection } from './settings/LocalDataSection'
import { PrivacySection } from './settings/PrivacySection'
import { SettingsFooter } from './settings/SettingsFooter'
import { UsageSection } from './settings/UsageSection'
import type { ApiKeyForm } from './settings/types'
import { useSettingsForm } from './settings/useSettingsForm'
import { useSaveDoctor } from './settings/useSaveDoctor'

type SettingsForm = ReturnType<typeof useSettingsForm>

function toApiKeyForm(form: SettingsForm, ready: boolean, hint: string | null): ApiKeyForm {
  return {
    native: form.native,
    ready,
    hint,
    input: form.keyInput,
    show: form.showKey,
    remember: form.rememberKey,
    setInput: form.setKeyInput,
    toggleShow: form.toggleShow,
    setRemember: form.setRememberKey,
    save: form.saveKey,
    clear: form.clearKey,
  }
}

export function SettingsScreen() {
  const navigate = useNavigate()
  const world = useGameStore((state) => state.world)
  const saveId = useGameStore((state) => state.saveId)
  const aiKeyReady = useGameStore((state) => state.aiKeyReady)
  const aiKeyHint = useGameStore((state) => state.aiKeyHint)
  const aiError = useGameStore((state) => state.aiError)
  const form = useSettingsForm(world?.settings)
  const doctor = useSaveDoctor()

  if (!world) return null
  const settings = world.settings
  const usage = world.aiUsage
  const aiKeyForm = toApiKeyForm(form, aiKeyReady, aiKeyHint)

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[var(--focus-max)]">
      <button type="button" className="btn-ghost -ml-2 mb-3 px-2" onClick={() => navigate('/more')}>
        <ArrowLeft size={16} /> 更多
      </button>
      <PageHeader eyebrow="Settings" title="设置" subtitle="叙事偏好、本地数据与隐私。" />

      <ActionLinks items={{ 存档与备份: '/settings?focus=saves', 叙事设置: '/settings?focus=ai' }} />
      <AppearanceSection />
      <TextPreference />

      <div data-focus="ai" tabIndex={-1}>
        <AiSettingsSection
          settings={settings}
          aiEnabled={settings.aiMode === 'llm'}
          keyReady={aiKeyReady}
          keyHint={aiKeyHint}
          aiError={aiError}
          testState={form.testState}
          form={aiKeyForm}
          onChangeProvider={form.changeProvider}
          onTest={() => void form.handleTest()}
        />
      </div>
      {usage && usage.calls > 0 ? <UsageSection usage={usage} /> : null}
      <PrivacySection native={form.native} />
      {form.dialog}
      <SavePanel form={form} doctor={doctor} season={world.season} week={world.week} />
      {doctor.picker}
      <DangerZone saveId={saveId} onRemoved={() => navigate('/')} />
      <SettingsFooter engineVersion={world.engineVersion} />
    </div>
  )
}

function SavePanel({ form, doctor, season, week }: {
  form: ReturnType<typeof useSettingsForm>
  doctor: ReturnType<typeof useSaveDoctor>
  season: number
  week: number
}) {
  const navigate = useNavigate()
  const saveNow = useGameStore((state) => state.saveNow)
  const exportCurrent = useGameStore((state) => state.exportCurrent)
  return (
    <div data-focus="saves" tabIndex={-1}>
      <LocalDataSection
        season={season}
        week={week}
        fileRef={form.fileRef}
        onSave={() => void saveNow()}
        onExport={exportCurrent}
        onImportFile={form.importFile}
        onImported={() => {
          if (useGameStore.getState().world) navigate('/game')
        }}
        doctor={{
          diagnosis: doctor.doctor?.report ?? null, onPick: doctor.run, onDismiss: doctor.dismiss,
          onBackup: () => void doctor.downloadBackup(), onRepaired: () => void doctor.downloadRepaired(),
        }}
      />
    </div>
  )
}
