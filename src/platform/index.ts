export {
  loadThemePreference,
  resolveSystemScheme,
  saveThemePreference,
  syncStatusBar,
  watchSystemScheme,
} from './appearance'
export type { ColorScheme, ThemePreference } from './appearance'
export { registerBackButton } from './backButton'
export { exportTextFile } from './fileExport'
export type { FileExportResult } from './fileExport'
export { HttpError, browserHttp, nativeHttp, selectHttp } from './http'
export type { HttpErrorKind, HttpMode, HttpPort, HttpRequest, HttpResponse } from './http'
export { clearApiKey, configureSecretStore, getLoadedApiKey, loadApiKey, saveApiKey } from './keyStore'
export type { SecretRecord, SecretStore } from './keyStore'
export { isNativePlatform } from './native'

export { watchBackground } from './lifecycle'
export { loadLargeText, saveLargeText } from './appearance'
