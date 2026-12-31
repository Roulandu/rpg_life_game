import {OpponentRead} from './OpponentRead'
import { StoryExit, Playbook } from './StoryExit'
import { positionGroup, type MatchMemory, type Route, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'
import { RetryOutlet, outletFork } from './RetryOutlet'
import { RotationDrill } from './RotationDrill'
import { Rehearse } from './Rehearse'
import { DuelReplay } from './DuelReplay'

const titles = {
  press: '他们会来两个人。你打算怎么破？',
  return: '那条传球线路，还跑一次吗？',
  break: '下次再从场边站起来，第一脚怎么踢？',
  retry: '把那次失误倒回去。下一回合，换一种解法。',
  recover: '康复期录像课 · 复出后试哪条路线？',
  bench: '替补席上的战术课 · 上场后先做什么？',
  regular: '如果明天再踢一场，你想试什么？',
}

function canManage(w: WorldState, memory: MatchMemory) {
  const p = w.office?.pitch
  return p?.trial && p.club === w.clubId && !w.retired && memory === p.memories[0]
}

function replay(w: WorldState, memory: MatchMemory) {
  return w.lastMatch?.keyMoments?.find(k => k.minute === memory.minute && k.outcome?.optionId === memory.input)
}

function legacyClip(clip:ReturnType<typeof replay>):clip is NonNullable<ReturnType<typeof replay>>{
  return !!clip && !clip.directed
}

function Rehearsals({world}:{world:WorldState}) {
  return world.lastMatch?.keyMoments?.map(m=><Rehearse key={m.id} moment={m}/>)
}

export function NextPlay({ world: w, memory }: { world: WorldState; memory: MatchMemory }) {
  const p = w.office!.pitch!
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  if (!canManage(w, memory)) return null
  const role = positionGroup(w.players[w.playerId].position)
  const mate = w.players[p.partner ?? '']
  const defense = ['GK','DEF'].includes(role)
  const choices = defense ? { link: '一起协防', solo: '抢先出击', safe: '守住位置' } :
    { link: '斜插接应', solo: '虚晃变向', safe: '稳住节奏' }
  const selected = p.route
  const clip = replay(w, memory)
  const retry = clip && outletFork(clip)
  return <><section className="episode-choice-box bg-card text-sm">
    <OpponentRead world={w}/>
    {selected ? <p className="font-bold">{memory.next ? '下场约定' : '原约定顺延'} · {choices[selected]}。等到合适的回合再执行。</p> :
      <><h3 className="font-bold">{retry ? '下场先怎么防？' : titles[memory.reaction]}</h3>
      <div className="mt-2 grid grid-cols-3 gap-1">
        {(Object.keys(choices) as Route[]).map(route =>
          <button type="button" key={route} className="btn-secondary min-h-12 px-1 text-xs"
            disabled={busy || (route === 'link' && mate?.clubId !== w.clubId)}
            onClick={() => void act({ type: 'nextPlay', route, match: memory.match })}>{choices[route]}</button>)}
      </div></>}
    {selected && <Playbook route={selected} keeper={role==='GK'} defense={defense}/>}
    <RotationDrill world={w} />
    <StoryExit world={w} />
  </section>
    {legacyClip(clip) && <details><summary className="min-h-11 cursor-pointer font-bold text-accent">
      重看 {memory.minute}′ · {memory.success ? '这次处理' : '失手的瞬间'}</summary>
      <DuelReplay moment={clip} /><p className="mb-3">{memory.line}</p>
    </details>}
    <Rehearsals world={w}/>
    {clip && <RetryOutlet key={memory.match} moment={clip} />}
  </>
}
