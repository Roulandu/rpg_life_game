import { contactKey, type Relationship, type WorldState } from '../domain'

export function migrateContacts(w: WorldState) {
  if (!w.office) return
  w.office.memoryClock = { weeks: 0 }
  const records = w.office.connections ??= {}
  function move(person: Relationship, clubId: string) {
    const old = person.id + ':' + person.nameZh
    const record = records[old]
    if (!record) return
    const key = contactKey(person, clubId)
    if (records[key]) return
    record.legacy = [...record.entries]
    if (clubId !== w.clubId) delete record.due
    records[key] = record
    delete records[old]
  }
  for (const r of Object.values(w.relationships)) move(r, w.clubId)
  for (const [id, former] of Object.entries(w.international?.former ?? {})) {
    for (const r of former) move(r, id)
  }
}