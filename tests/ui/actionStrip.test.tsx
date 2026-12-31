import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Toast } from '../../src/ui/components/Toast'
import { useGameStore } from '../../src/store'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

it.each(['awaiting','result'] as const)('关键球 %s 的比分不被普通推进消息盖住，错误仍显示', phase => {
  const livePlayback = { ...useGameStore.getState().livePlayback, phase }
  useGameStore.setState({ livePlayback, notice: '推进 2 天', error: null })
  const view = render(<Toast />)
  expect(screen.queryByRole('status')).toBeNull()
  view.unmount()
  useGameStore.setState({ error: '存档失败' })
  render(<Toast />)
  expect(screen.getByRole('status')).toHaveTextContent('存档失败')
})

import { playToKeyMoments } from '../fixtures/matchday'

it('新签约的保存提示不覆盖录像室队名，保存错误仍然可见',()=>{
  const {world}=playToKeyMoments()
  world.lastMatch=null
  world.office!.pitch={mode:'manual',club:world.clubId,memories:[],trial:{success:true,scored:true,line:'破门',path:['seq:2:shoot']}}
  useGameStore.setState({world,notice:'生涯已创建，并自动保存。',error:null})
  const {unmount}=render(<Toast/>)
  expect(screen.queryByRole('status')).toBeNull()
  unmount()
  useGameStore.setState({error:'写入异常'})
  render(<Toast/>)
  expect(screen.getByRole('status')).toHaveTextContent('写入异常')
})

it('战术板内已有首战选择，不在顶层重复遮挡页面',()=>{
  const {world}=playToKeyMoments()
  world.lastMatch=null
  world.office!.pitch={mode:'manual',club:world.clubId,memories:[],route:'solo',trial:{success:true,scored:true,line:'破门',path:['seq:2:shoot']}}
  useGameStore.setState({world,notice:'首战战术 · 我来破局',error:null})
  render(<Toast/>)
  expect(screen.queryByRole('status')).toBeNull()
})
