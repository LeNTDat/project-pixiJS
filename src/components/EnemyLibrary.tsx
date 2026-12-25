import {tiers,tuning} from '../pixi/enemyAI'
import {useEffect,useState} from 'react'
import {useStoreData} from '../stores/storeData'
import {species,colors,classes,ranks,kits,type Spawn,type Species,type Rank} from '../pixi/enemyStats'
import type {Enemy,EnemyManager} from '../pixi/enemies'
import './EnemyLibrary.css'

function spec(species:Species,profile:string,level=1,rank:Rank='Normal'):Spawn{
 return {species,profile,level,rank,kit:kits(species,profile)[0]}
}
const green=spec('Slime','Green'),goblin=spec('Goblin','Warrior',15),archer=spec('Goblin','Archer',18,'Veteran')
const orc=spec('Orc','Warrior',24,'Elite'),heavy=spec('Orc','Berserker',30,'Mini Boss')
const compare=(c:Spawn)=>tiers.map((_,i)=>({...c,tier:i+1}))
const presets:Record<string,Spawn[]>={
 'Intelligence comparison':compare(goblin),'Heavy comparison':compare(heavy),
 'Defense comparison':compare(spec('Goblin','Defender',15)),'Ranged comparison':compare(archer),
 'Stamina pressure':compare(goblin),'Adaptive behavior':[{...goblin,tier:5}],
 'Mixed crowd':[...compare(goblin),{...orc,tier:4},{...archer,tier:3},{...green,tier:1},{...heavy,tier:3},{...spec('Slime','Red'),tier:2}],
 'Green Slime':[green],'Ten Slimes':colors.map(v=>spec('Slime',v)),
 'Goblin Warrior':[goblin],'Goblin Archer':[archer],'Orc Warrior':[orc],'Orc Berserker':[heavy],
 'Mixed patrol':[goblin,orc,archer],'Pink support':[spec('Slime','Pink',10),green,spec('Slime','Blue')],
 'Black drain':[spec('Slime','Black',10)],'Fire Dragon':[spec('Dragon','Fire Dragon',40,'Boss')]
}
const labels={ai:'Enable AI',incoming:'Take damage',outgoing:'Deal damage',dummy:'Training Dummy',showHits:'Hitboxes',showBodies:'Hurtboxes',showState:'AI state',showResources:'Resources'} as const
const clear=()=>window.dispatchEvent(new Event('game-panel'))
function inspect(e:Enemy,m:EnemyManager){
 const b=e.brain
 const pct=(x:number,max:number)=>max?Math.round(100*x/max)+'%':'N/A'
 const remaining=e.dodgeTime>=0?tuning.dodgeMs-e.dodgeTime:!e.clip.loop?e.clip.ms.slice(e.frame).reduce((a,v)=>a+v,0)-e.elapsed:Math.max(e.cast,e.lock,b.until-m.time,0)
 const s=e.stats
 return <section className="enemy-inspect">
  <strong>#{e.id} · {e.name} · Lv {e.config.level} {e.config.rank}</strong>
  <div>Tier {e.tier} / {tiers[e.tier-1].name} · {b.previous} → {b.intention}</div>
  <div>{b.reason} · {b.decisions} evaluations</div>
  <div>Threat {b.threat?.kind??'none'} · ETA {b.threat?Math.round(b.threat.eta)+' ms':'–'} · count {b.threats}</div>
  <div>Reaction {b.delay||tiers[e.tier-1].delay} ms · {b.pending?b.pending.action+' in '+Math.max(0,Math.ceil(b.pending.at-m.time))+' ms':'none pending'}</div>
  <div>Preferred {Math.round(Math.abs(e.slot)||e.range)} px · distance {Math.round(Math.abs(m.playerX-e.x))} px</div>
  <div>STA {pct(e.stamina,e.stats.maxStamina)} · MP {pct(e.mp,e.stats.maxMana)} · commitment {Math.ceil(remaining)} ms</div>
  <div>Available {b.block?'Block ':''}{b.dodge?'Dodge':''}{!b.block&&!b.dodge?'none':''} · guard {e.guarding?'active':'off'}</div>
  {e.tier>=3&&<div>Utility {Object.entries(b.scores).map(([key,v])=>key+' '+v.toFixed(1)).join(' · ')}</div>}
  <div>Memory ({b.memory.length}) {b.memory.slice(-6).map(i=>i.kind).join(', ')} · range adjustment {b.adaptation}</div>
  <div>Dodge CD {Math.ceil(e.dodgeDelay)} ms · Guard CD {Math.ceil(e.guardDelay)} ms</div>
  <div>History {b.history.map(i=>i.kind).join(' → ')} · {b.outcome}</div>
  <div>{e.state} · {e.action} {e.frame+1}/{e.clip.ms.length}</div>
  <div>X {e.x.toFixed(1)} Y 0 · {e.facing===1?'Right':'Left'} · {e.target?'Player':'No target'}</div>
  <div>HP {Math.ceil(e.hp)}/{s.maxHealth} MP {Math.ceil(e.mp)}/{s.maxMana} ST {Math.ceil(e.stamina)}/{s.maxStamina}</div>
  <div>{Object.entries(s.attributes).map(([k,v])=>k+' '+v).join(' · ')}</div>
  <div>Armor {s.physicalDefense} · {e.weapon??'Natural'} · {e.damage.toFixed(1)} {s.type}</div>
  <div>{Object.entries(s.res).map(([k,v])=>k+' '+v+'%').join(' · ')}</div>
  <div>Cooldown {Math.ceil(e.cooldown)} ms · {e.lock?e.state+' '+Math.ceil(e.lock)+' ms':e.guarding?'Guard':e.stamina===0?'Exhausted':'Unlocked'}</div>
  <div>Status · {e.effects.meters.map(m=>m.key+' '+(m.left?Math.ceil(m.left)+'ms':m.value.toFixed(0)+'%')).join(', ')||'None'}</div>
 </section>
}
function Controls({m}:{m:EnemyManager}){
 "use no memo"
 useStoreData(s=>s.enemyTick)
 const [c,set]=useState(green),[count,number]=useState(3),[side,position]=useState('Auto')
 const [tier,selectTier]=useState(2)
 const [solo,isolate]=useState(false)
 const profiles=c.species==='Slime'?colors:c.species==='Dragon'?['Fire Dragon']:classes
 const selected=m.list.find(e=>e.id===m.selected)
 function spawn(group:Spawn[],test=''){
  if(solo){
   m.clear()
   group=[group.find(item=>item.tier===tier)??group[0]]
  }
  for(const [i,config] of group.entries()){
   const dragon=config.species==='Dragon'
   const limit=Math.max(1,m.halfWidth-(dragon?230:55))
   const start=dragon?310:config.kit==='bow'?200:100
   const sign=side==='Left'?-1:side==='Right'?1:i%2?-1:1
   const candidates:number[]=[]
   for(let d=start;d<=2*m.halfWidth;d+=dragon?200:50){
    candidates.push(m.playerX+sign*d)
    if(side==='Auto')candidates.push(m.playerX-sign*d)
   }
   const x=candidates.find(v=>Math.abs(v)<limit&&m.list.every(e=>Math.abs(e.x-v)>e.radius+24))
   const e=m.spawn({...config,tier:config.tier??tier},x??Math.max(-limit,Math.min(limit,m.playerX+sign*(start+60*i))),true)
   if(test==='Stamina pressure')e.stamina=e.stats.maxStamina*.2
   if(test==='Pink support'&&i===1||test==='Black drain')e.hp*=.45
   if(!i)m.selected=e.id
  }
 }
 return <>
  <div className="enemy-grid">
   <label>AI Tier<select value={tier} onChange={ev=>selectTier(+ev.target.value)}>{tiers.map((t,i)=><option key={t.name} value={i+1}>{i+1} {t.name}</option>)}</select></label>
   <label><input type="checkbox" checked={solo} onChange={ev=>isolate(ev.target.checked)}/>Solo test (replace group)</label>
   <button disabled={!selected} onClick={()=>selected?.changeTier(tier)}>Apply to selected</button>
   <button onClick={()=>m.list.forEach(e=>e.changeTier(tier))}>Apply to group</button>
   <button disabled={!selected} onClick={()=>selected?.brain.resetMemory()}>Reset memory</button>
   <button disabled={!selected} onClick={()=>selected?.resetBehavior()}>Reset behavior</button>
   <label>Species<select value={c.species} onChange={e=>{const k=e.target.value as Species;set(spec(k,k==='Dragon'?'Fire Dragon':k==='Slime'?'Green':'Warrior',c.level,c.rank))}}>{species.map(k=><option key={k}>{k}</option>)}</select></label>
   <label>{c.species==='Slime'?'Variant':'Class'}<select value={c.profile} onChange={e=>set(spec(c.species,e.target.value,c.level,c.rank))}>{profiles.map(k=><option key={k}>{k}</option>)}</select></label>
   <label>Level<input type="number" min="1" max="40" value={c.level} onChange={e=>set({...c,level:Math.min(40,Math.max(1,Math.floor(+e.target.value)))})}/></label>
   <label>Rank<select value={c.rank} onChange={e=>set({...c,rank:e.target.value as Rank})}>{ranks.map(k=><option key={k}>{k}</option>)}</select></label>
   <label>Loadout<select value={c.kit} onChange={e=>set({...c,kit:e.target.value as Spawn['kit']})}>{kits(c.species,c.profile).map(k=><option key={k}>{k}</option>)}</select></label>
   <label>Count<input type="number" min="1" max="20" value={count} onChange={e=>number(Math.min(20,Math.max(1,Math.floor(+e.target.value))))}/></label>
   <label>Placement<select value={side} onChange={e=>position(e.target.value)}>{['Auto','Left','Right'].map(k=><option key={k}>{k}</option>)}</select></label>
   <button onClick={()=>m.paused=!m.paused}>{m.paused?'Resume':'Pause'} AI</button>
   {(Object.keys(labels) as (keyof typeof labels)[]).map(k=><label key={k}><input type="checkbox" checked={m[k]} onChange={e=>{m[k]=e.target.checked;useStoreData.setState({enemyTick:-performance.now()})}}/>{labels[k]}</label>)}
   <button onClick={()=>spawn([c])}>Spawn Enemy</button><button onClick={()=>spawn(Array(count).fill(c))}>Spawn Group</button>
  </div>
  <details open><summary>Quick tests</summary><div className="enemy-grid">{Object.entries(presets).map(([name,group])=><button key={name} onClick={()=>spawn(group,name)}>{name}</button>)}</div></details>
  <label>Inspector · {m.list.length} alive / fading<select value={m.selected} onChange={e=>m.selected=+e.target.value}><option value={0}>Automatic HUD</option>{m.list.map(e=><option key={e.id} value={e.id}>#{e.id} T{e.tier} {e.name}</option>)}</select></label>
  {selected&&inspect(selected,m)}
  {m.showState&&<section className="enemy-inspect">
   <div>Attacking {m.list.filter(e=>e.alive&&e.attacking).length}</div>
   {selected&&<>
    <div>Intent {Math.sign(selected.vx)} / actual {selected.actualVx.toFixed(1)} px/s</div>
    <div>Range {selected.range} / slot {selected.slot?(m.playerX+selected.slot).toFixed(1):'-'}</div>
    <div>Separation {selected.correction.toFixed(1)} px/s / stuck {Math.round(selected.stuckMs)} ms</div>
   </>}
  </section>}
  <div className="enemy-grid">
   <button disabled={!selected} onClick={()=>selected?.restore()}>Restore resources</button>
   <button disabled={!selected} onClick={()=>m.reset(m.selected)}>Reset Enemy</button>
   <button disabled={!selected} onClick={()=>m.remove(m.selected)}>Remove Selected</button>
   <button onClick={()=>m.clear()}>Clear All</button>
   <button onClick={()=>m.list.slice().forEach(e=>m.reset(e.id))}>Reset All</button>
   <a href="/dashboard">Exit lab</a>
  </div>
 </>
}
export default function EnemyLibrary(){
 const m=useStoreData(s=>s.enemies)
 const [open,set]=useState(true)
 useEffect(()=>{
  const show=()=>{clear();set(true)}
  window.addEventListener('open-enemy-library',show)
  return ()=>window.removeEventListener('open-enemy-library',show)
 },[])
 return <aside className={'enemy-library'+(open?' opened':'')} onPointerDown={clear} onFocus={clear} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){clear();set(false)}}}>
  <button className="enemy-title" onClick={()=>{clear();set(!open)}}>Developer Enemy Library {open?'−':'+'}</button>
  {open&&(m?<Controls m={m}/>:<p>Loading arena…</p>)}
 </aside>
}
