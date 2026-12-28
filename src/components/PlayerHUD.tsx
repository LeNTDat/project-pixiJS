import {derivePlayer,resourceLevelBonus} from '../pixi/playerResources'
import {resourceText,resourceRatio,resourceValue,resourceFontScale} from './resourceDisplay'
import {useLayoutEffect,useRef} from 'react'
import {useStoreData as store} from '../stores/storeData'
import {bonuses} from '../pixi/inventory'
import {dummyStats} from '../pixi/encounter'
import {HudEffects} from './HudEffects'
import {resetResources} from './Settings/CombatSettings'
import './PlayerHUD.css'

export const dimensions={HP:[160,12],MP:[140,8],Stamina:[140,8]} as const
type Resource=keyof typeof dimensions
const icons={
  HP:<><path fill="#ad293e" d="M1 3h2V2h4v2h2V2h4v1h2v6h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1z"/><path fill="#ff5762" d="M1 4h2V3h4v2h2V3h4v5h-2v2H9v2H7v-1H5V9H3V8H1z"/><path fill="#ffead9" d="M3 4h3v1H4v2H3z"/></>,
  MP:<><path fill="#3475ce" d="M7 0h2v2h2v2h2v2h2v4h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1V6h2V4h2V2h2z"/><path fill="#6ddaff" d="M7 1h2v2h1v2h1v4H3V6h2V4h2z"/><path fill="#c5f7ff" d="M7 2h2v6H5V6h1V4h1z"/><path fill="#539fff" d="M6 9h4v3H9v2H7v-2H6z"/></>,
  Stamina:<><path fill="#299455" d="M8 1h7L9 7h5L3 16l3-7H2z"/><path fill="#80ec83" d="M7 0h7L8 6h5L3 15l3-7H1z"/><path fill="#edffc4" d="M7 0h4L4 7H2z"/></>
}

function Gauge({name,max}:{name:Resource,max:number}){
  const [width,height]=dimensions[name]
  const fill=useRef<HTMLElement>(null)
  const trail=useRef<HTMLElement>(null)
  const digits=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    let previous=-1
    const bar=fill.current!, text=digits.current!
    function paint(s:ReturnType<typeof store.getState>){
      const raw=name==='HP'?s.vitals.health:name==='MP'?s.vitals.mana:s.energy
      const pixels=width*resourceRatio(raw,max)
      const label=resourceText(raw,max)
      if(text.textContent!==label)text.textContent=label
      if(previous===pixels)return
      bar.style.width=pixels+'px'
      if(trail.current){
        trail.current.style.transition=pixels<previous?'width 300ms steps(12,end) 350ms':'none'
        trail.current.style.width=pixels+'px'
      }
      previous=pixels
    }
    paint(store.getState())
    return store.subscribe(paint)
  },[name,width,max])
  return <div className={'gauge '+name} aria-label={name}>
    <svg viewBox="0 0 16 16" aria-hidden="true">{icons[name]}</svg>
    <strong>{name==='Stamina'?'STA':name}</strong>
    <div className="track" style={{width,height}}>
      {name==='HP'&&<i className="damage-trail" ref={trail}/>}
      <i ref={fill} className="fill"/>
    </div>
    <b ref={digits} style={{fontSize:resourceFontScale(max,13)+'em'}}/>
  </div>
}

function Indicators(){
  const meters=store(s=>s.meters.player)
  const running=store(s=>s.running)
  return <HudEffects run={running} meters={meters}/>
}

export function PlayerResources(){
  const player=store(s=>s.training.player)
  const inv=store(s=>s.inventory)
  const max=store(s=>s.gameplay.stMax)+(bonuses(inv).mods.stamina??0)+resourceLevelBonus(inv.level)
  const {maxHealth,maxMana}=derivePlayer(player,inv.level,bonuses(inv))
  const reward=store(s=>s.progressionNotice)
  return (
    <aside className="resources" aria-label="Player resources">
      <div className="hud-frame" style={{'--track':Math.max(...Object.values(dimensions).map(d=>d[0]))+'px'} as React.CSSProperties}>
        <Gauge name="HP" max={maxHealth}/>
        <Gauge name="MP" max={maxMana}/>
        <Gauge name="Stamina" max={max}/>
      </div>
      <Indicators/>
      {reward&&<output className="exp-feedback" aria-live="polite">{reward.levels?'Level Up · Lv. '+reward.level+' · ':''}+{reward.xp} EXP</output>}
    </aside>
  )
}
export function PlayerHUD(){
  const defeated=store(s=>!s.vitals.health)
  const down=store(s=>!s.vitals.dummyHealth)
  return <>
    <TargetPanel/>
    {(defeated||down)&&<button className="respawn" onClick={resetResources}>{defeated?'Defeated':'Dummy down'} · Reset</button>}
  </>
}

export function EnemyHUD({name,hp,max,children}:{name:string,hp:number,max:number,children?:React.ReactNode}){
  const width=280*resourceRatio(hp,max)
  const trail=useRef<HTMLElement>(null)
  const previous=useRef(280)
  useLayoutEffect(()=>{
    const el=trail.current!
    el.style.transition=previous.current>width?'width 300ms steps(12,end) 350ms':'none'
    el.style.width=width+'px'
    previous.current=width
  },[width])
  return <aside className="enemy-hud">
    <div className="hud-frame">
      <strong>{name}</strong><b style={{fontSize:resourceFontScale(max,13)+'em'}}>{resourceText(hp,max)}</b>
      <div className="enemy-track"><i ref={trail}/><i style={{width}}/></div>
    </div>
    {children}
  </aside>
}
function TargetPanel(){
  "use no memo"
  const id=store(s=>s.combatTarget)
  const health=store(s=>s.vitals.dummyHealth)
  const training=store(s=>s.training)
  const meters=store(s=>s.meters.dummy)
  store(s=>s.enemyTick)
  const manager=store(s=>s.enemies)
  const enemy=manager?.focus()
  if(enemy&&manager)return <EnemyHUD key={enemy.id} name={enemy.name} hp={enemy.hp} max={enemy.stats.maxHealth}>
    <div style={{background:'#12182aea',padding:'4px 10px',fontSize:12}}>
      Lv {enemy.config.level} · {enemy.config.rank}
      {manager.showState&&<div>{enemy.state} · {enemy.action} · {enemy.target?'Player':'–'}</div>}
      {manager.showResources&&<div>MP <b>{resourceValue(Math.min(enemy.mp,enemy.stats.maxMana))}</b> / ST <b>{resourceValue(Math.min(enemy.stamina,enemy.stats.maxStamina))}</b></div>}
    </div>
    <HudEffects meters={enemy.effects.meters}/>
  </EnemyHUD>
  if(id!=='dummy'||health<=0||manager?.dummy===false)return null
  return <EnemyHUD key={id} name="Training Dummy" hp={health} max={dummyStats(training).maxHealth}><HudEffects meters={meters}/></EnemyHUD>
}
