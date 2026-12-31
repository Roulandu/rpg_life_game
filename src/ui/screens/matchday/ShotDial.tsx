import {useMemo} from 'react'
import {keeperPose,strikeStyle,type KeyMoment} from '../../../domain'
import {BallWindow} from './PowerShot'

export function gate(m:KeyMoment,id:string,fake:number){
  const technique=strikeStyle(m,id)
  if(technique)return technique
  let start=-1,end=-1
  for(let i=0;i<=100;i++){
    const g=keeperPose(m,i,fake)
    if(!open(id,g))continue
    if(start<0)start=i
    end=i
  }
  return start<0?undefined:{start,end}
}

function open(id:string,g:ReturnType<typeof keeperPose>){
  if(id.endsWith(':lob'))return g.advance>=.4 && g.advance<=.87
  if(id.endsWith(':panenka'))return g.t>=.62
  return g.t>0
}

function closing(m:KeyMoment,beat:number,fake:number,x?:number){
  if(x==null || Math.abs(x-50)<4)return false
  const pose=keeperPose(m,beat,fake)
  return pose.t>0 && (x-50)*pose.direction>0
}

export function ShotDial({m,id,beat,fake,x}:{m:KeyMoment;id:string;beat:number;fake:number;x?:number}){
  const style=useMemo(()=>gate(m,id,fake),[m,id,fake])
  return <BallWindow style={style} beat={beat} crowded={closing(m,beat,fake,x)}/>
}
