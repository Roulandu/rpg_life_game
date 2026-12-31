import type { WorldState } from '../../../domain'

export function inVideoRoom(w: WorldState) {
  const s = w.office?.pitch
  return !!s?.trial && !s.route && !w.lastMatch && !w.retired && s.club === w.clubId && !s.memories.length
}
