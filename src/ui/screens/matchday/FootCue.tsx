export function FootCue({time,target,margin}:{time:number;target:number;margin:number}){
  const left=Math.max(0,target-margin)
  const right=Math.min(100,target+margin)
  return <div aria-label="我的出脚和理想时机" className="mb-2 text-xs font-bold">
    <div className="flex justify-between">
      <span className="text-cyan-300">我 {time}</span>
      <span className="text-lime-300">最佳 {target}　有效 {left}–{right}</span>
    </div>
    <div className="relative my-2 h-2 rounded-full bg-slate-700">
      <span className="absolute h-2 bg-lime-400/60" style={{left:left+'%',width:(right-left)+'%'}}/>
      <span className="absolute -top-1 h-4 w-1 bg-lime-300" style={{left:target+'%'}}/>
      <span className="absolute -top-0.5 size-3 -translate-x-1/2 rotate-45 border border-slate-950 bg-cyan-300" style={{left:time+'%'}}/>
    </div>
  </div>
}
