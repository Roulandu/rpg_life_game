export { GameDatabase, db } from './db'
export type { MetaRow, SecretRow } from './db'
export {
  buildEnvelope,
  clearLastSaveId,
  createSaveId,
  deleteSave,
  exportWorld,
  getLastSaveId,
  hasSave,
  importSave,
  importWorld,
  listSaves,
  loadWorld,
  saveWorld,
  saveSuccessor,
  replaceWithBackup,
  setLastSaveId,
  summarizeWorld,
} from './repository'
export { diagnoseSaveText } from './diagnose'
export type { SaveDiagnosis, SaveIssue } from './diagnose'
