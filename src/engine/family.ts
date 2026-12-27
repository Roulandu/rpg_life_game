import { familyOptions, familyWeek } from '../domain'
import type { FamilyChoice, Household, WorldState } from '../domain'
import { createRng } from '../lib'
import { familySupport, keepFamilyNote, relocateHome, visitFamily } from './familyLife'

function together(w: WorldState, d: Household, id: FamilyChoice) {
  const player = w.players[w.playerId]
  const p = d.partner
  d.last = familyWeek(w)
  if (id === 'meet') {
    const name = createRng(w.seed, 'partner', player.id).pick(['林溪', '小满', '方宁', '阿澈', '安然'])
    d.partner = { id: 'partner:' + player.id, name, birth: player.birthYear, since: w.season, weeks: 0, bond: 50 }
    return keepFamilyNote(w, d, '在朋友的聚会上认识同龄的' + name + '，决定开始交往。', true)
  }
  if (!p) return null
  familySupport(w, 1, 3)
  if (id === 'date') {
    p.bond = Math.min(100, p.bond + 8)
    return keepFamilyNote(w, d, '和' + p.name + '一起散步，聊了聊未来的生活。', true)
  }
  if (id === 'marry') {
    p.married = p.weeks
    return keepFamilyNote(w, d, '与' + p.name + '共同决定结婚。', true)
  }
  const name = d.children.length ? '小禾' : '小星'
  d.children.push({ id: 'child:' + player.id + ':' + d.children.length, name, birth: w.season, joined: p.weeks })
  return keepFamilyNote(w, d, '欢迎' + name + '加入家庭。')
}

function afterCareer(w: WorldState, d: Household, choice: 'home' | 'community') {
  d.retirement = choice
  if (choice === 'home') {
    familySupport(w, 8, 5)
    return keepFamilyNote(w, d, '退役后回家定居，把周末留给家人。')
  }
  familySupport(w, 3, 8)
  return keepFamilyNote(w, d, '退役后与家人每周一起带社区孩子踢球。')
}

export function familyAction(w: WorldState, id: FamilyChoice) {
  const d = w.office?.family
  if (!d || !familyOptions(w).includes(id)) return null
  switch (id) {
    case 'home': case 'community': return afterCareer(w, d, id)
    case 'apart': case 'move': return relocateHome(w, d, id === 'move')
    case 'visit': return visitFamily(w, false)
    case 'enable': case 'disable':
      d.romance = id === 'enable'
      return d.romance ? '已开启感情线' : '已关闭感情线，保留既有记录'
    default: return together(w, d, id)
  }
}
