import { Upload } from 'lucide-react'
import { isNativePlatform } from '../../../platform'
import { TitleSaveList } from './TitleSaveList'

export function TitleAside({ onImport }: { onImport: () => void }) {
  const storageZh = isNativePlatform() ? '存档保存在本机 App 存储' : '存档保存在本机浏览器'

  return (
    <>
      <TitleSaveList />

      <section className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <p className="min-w-36 flex-1 text-xs leading-relaxed text-muted">
          {storageZh}。无需账号，换设备前请先导出备份。
        </p>
        <button type="button" className="btn-secondary px-3" onClick={onImport}>
          <Upload size={15} /> 选择 JSON
        </button>
      </section>
    </>
  )
}
