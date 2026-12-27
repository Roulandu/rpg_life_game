import { farewellGuests, farewellHosts, farewellView, type WorldState, type CareerAction } from '../domain'
import { matchInProgress } from './dayContext'

export function startFarewell(w: WorldState, id: string, invites: string[]) {
  if (matchInProgress(w) || !Array.isArray(invites) || invites.length > 4) return null
  const host = farewellHosts(w).find(person => person.id === id)
  if (!host) return null
  const guests = farewellGuests(w, id).filter(person => invites.includes(person.id))
  if (guests.length !== invites.length) return null
  w.office!.farewells!.unshift({ host, season: w.season, week: w.week, guests, choices: [] })
  return host.name + '的告别赛开场了。'
}

export function playFarewell(w: WorldState, a: Extract<CareerAction, { type: 'exhibition' }>) {
  const g = w.office?.farewells?.[0]
  if (!g || matchInProgress(w) || g.host.id !== a.host || g.choices.length !== a.step) return null
  if (!farewellView(w, g).options.some(o => o.id === a.id)) return null
  g.choices.push(a.id)
  const view = farewellView(w, g)
  if (view.options.length) return view.timeline.at(-1)!
  return '全场起立，为' + g.host.name + '送上最后的掌声。'
}
