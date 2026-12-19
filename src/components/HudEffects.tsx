import {useEffect,useRef} from 'react'
import {config,type Meter} from '../pixi/status'
import names from '../assets/status/effects.json'
import atlas from '../assets/status/effects.png'
function Icon({name}:{name:string}){
  return <i aria-hidden="true" style={{backgroundImage:'url('+atlas+')',backgroundPosition:-24*names.indexOf(name)+'px 0'}}/>
}
export function HudEffects({meters,run}:{meters:(Meter&{positive?:boolean})[],run?:boolean}){
  const list=useRef<HTMLDivElement>(null)
  // Hover by screen coordinates, leaving pointer events on the game canvas.
  useEffect(()=>{
    const root=list.current!
    function move(e:PointerEvent){
      for(const icon of root.querySelectorAll<HTMLElement>('[data-tip]')){
        const r=icon.getBoundingClientRect()
        icon.classList.toggle('tip',e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom)
      }
    }
    window.addEventListener('pointermove',move)
    return ()=>window.removeEventListener('pointermove',move)
  },[])
  return <div className="hud-effects" ref={list}>
    {run!==undefined&&<div data-tip="Run (R)" aria-label="Run enabled" aria-pressed={run} className={run?'buff':'dim'}><Icon name="boot"/></div>}
    {meters.filter(m=>m.left>0).map(m=>{
      const c=config[m.key]
      return <div key={m.key} className={m.positive?'buff':'debuff'} aria-label={c.name} data-tip={c.name+' · '+c.effect}>
        <Icon name={m.key}/>{(Math.ceil(m.left/100)/10).toFixed(1)}s
      </div>
    })}
  </div>
}
