import {EnemyDurabilityLab} from './EnemyDurabilityLab'
import {EnemyEffectLab} from './EnemyEffectLab'
import {createInstance,materials,type Material} from '../pixi/equipmentData'
import {hasModularBody,loadEnemyGear,loadModularBody,visualPreview} from '../pixi/enemyModularView'
import {itemArt} from '../pixi/armor'
import {switchTiming} from '../pixi/enemies'
import {bagSize,baseKey,catalog,compatibleOff,fits,instance,mainSlot,offSlot,slots,weights,type Inventory} from '../pixi/inventory'
import {elements,type ElementId} from '../pixi/elements'
import {humanoidSkills,skillFrame} from '../pixi/enemyHumanoidSkills'
import {tiers,tuning} from '../pixi/enemyAI'
import {useEffect,useRef,useState} from 'react'
import {useStoreData} from '../stores/storeData'
import {species,colors,classes,ranks,kits,type Spawn,type Species,type Rank} from '../pixi/enemyStats'
import type {Enemy,EnemyManager} from '../pixi/enemies'
import './EnemyLibrary.css'

function spec(species:Species,profile:string,level=1,rank:Rank='Normal'):Spawn{
 return {species,profile,level,rank,kit:kits(species,profile)[0],element:profile==='Mage'?'electric':profile==='Shaman'?'ice':undefined}
}
const green=spec('Slime','Green'),goblin=spec('Goblin','Warrior',15),archer=spec('Goblin','Archer',18,'Veteran')
const orc=spec('Orc','Warrior',24,'Elite'),heavy=spec('Orc','Berserker',30,'Mini Boss')
const compare=(c:Spawn)=>tiers.map((_,i)=>({...c,tier:i+1}))
const presets:Record<string,Spawn[]>={
 'Intelligence comparison':compare(goblin),'Heavy comparison':compare(heavy),
 'Defense comparison':compare(spec('Goblin','Defender',15)),'Ranged comparison':compare(archer),
 'Stamina pressure':compare(goblin),'Adaptive behavior':[{...goblin,tier:5}],
 'Mixed combat (20)':Array.from({length:20},(_,index)=>{
  const options=[spec('Slime','Purple',20,'Elite'),spec('Goblin','Brawler',20,'Elite'),
   spec('Orc','Archer',20,'Elite'),spec('Slime','Pink',20,'Elite')]
  return {...options[index%options.length],tier:3}
 }),
 'Mixed crowd':[...compare(goblin),{...orc,tier:4},{...archer,tier:3},{...green,tier:1},{...heavy,tier:3},{...spec('Slime','Red'),tier:2}],
 'Green Slime':[green],'Ten Slimes':colors.map(v=>spec('Slime',v)),
 'Goblin Warrior':[goblin],'Goblin Archer':[archer],'Orc Warrior':[orc],'Orc Berserker':[heavy],
 'Mixed patrol':[goblin,orc,archer],'Pink support':[spec('Slime','Pink',10),green,spec('Slime','Blue')],
 'Black drain':[spec('Slime','Black',10)],'Fire Dragon':[spec('Dragon','Fire Dragon',40,'Boss')]
}
const groupPresets:Record<string,Spawn[][]>={
 'Goblin melee group':[[goblin,spec('Goblin','Brawler',15,'Veteran'),spec('Goblin','Rogue',15,'Veteran')]],
 'Goblin mixed melee and ranged':[[goblin,archer,spec('Goblin','Mage',18,'Elite')]],
 'Orc frontline group':[[orc,heavy,spec('Orc','Spearman',24,'Elite')]],
 'Orc Defender and Shaman':[[spec('Orc','Defender',24,'Elite'),spec('Orc','Shaman',24,'Elite'),orc]],
 'Mixed Slime group':[[green,spec('Slime','Pink',10,'Elite'),spec('Slime','Black',10,'Elite')]],
 'Tier 1 versus Tier 5 groups':[Array.from({length:3},()=>({...goblin,tier:1})),Array.from({length:3},()=>({...goblin,tier:5}))],
 'Multiple independent groups':[[goblin,archer],[orc,heavy],[green,spec('Slime','Pink',10,'Elite')]],
}
const labels={ai:'Enable AI',incoming:'Take damage',outgoing:'Deal damage',dummy:'Training Dummy',showHits:'Hitboxes',showBodies:'Hurtboxes',showState:'AI state',showResources:'Resources'} as const
const clear=()=>window.dispatchEvent(new Event('game-panel'))
function inspect(e:Enemy,m:EnemyManager){
 const b=e.brain
 const pct=(x:number,max:number)=>max?Math.round(100*x/max)+'%':'N/A'
 const remaining=e.dodgeTime>=0?tuning.dodgeMs-e.dodgeTime:!e.clip.loop?e.clip.ms.slice(e.frame).reduce((a,v)=>a+v,0)-e.elapsed:Math.max(e.cast,e.lock,b.until-m.time,0)
 const s=e.stats
 const group=m.groupInfo(e),t=group.tactic
 return <section className="enemy-inspect">
  <strong>#{e.id} · {e.name} · Lv {e.config.level} {e.config.rank}</strong>
  <div>Tier {e.tier} / {tiers[e.tier-1].name} · {b.previous} → {b.intention}</div>
  <div>{b.reason} · {b.decisions} evaluations</div>
  <div>Threat {b.threat?.kind??'none'} · ETA {b.threat?Math.round(b.threat.eta)+' ms':'–'} · count {b.threats}</div>
  <div>Reaction {b.delay||tiers[e.tier-1].delay} ms · {b.pending?b.pending.action+' in '+Math.max(0,Math.ceil(b.pending.at-m.time))+' ms':'none pending'}</div>
  <div>Group {group.id??'Independent'} � {group.members.length} nearby</div>
  {group.members.length>0&&<div>Species {Array.from(new Set(group.members.map(member=>member.config.species))).join(', ')} � Classes {Array.from(new Set(group.members.map(member=>member.config.profile))).join(', ')}</div>}
  <div>Group role {t?.role??'Independent'} � {t?.reason??'No group decision'}</div>
  <div>Group position {t?.offset===undefined||b.lastX===undefined?'�':Math.round(b.lastX+t.offset)+' px'} � Protected ally {t?.protect===undefined?'�':'#'+t.protect}</div>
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
const equipmentIcons=import.meta.glob<string>('../assets/inventory/item-*.png',{eager:true,import:'default',query:'?url'})

function WeaponLoadout({label,inv}:{label:string,inv:NonNullable<Enemy['primary']>['inv']}){
 return <div>{label} · {[mainSlot,offSlot].map(slot=>{
  const item=instance(inv,slot)
  return item?<span key={slot} title={item.id}>{catalog[item.definition].name} {item.material} {item.grade} · {item.rarity} · {item.durability}/{item.maxDurability} · </span>:<span key={slot}>Empty · </span>
 })}</div>
}
function VisualEquipmentTest({enemy}:{enemy:Enemy}){
 const [inv,setInv]=useState<Inventory>(),[slot,setSlot]=useState(0),[key,setKey]=useState('')
 const [material,setMaterial]=useState<Material>('Iron')
 const [frame,setFrame]=useState(0),[action,setAction]=useState('idle')
 const [facing,setFacing]=useState(1),[anchors,setAnchors]=useState(false)
 const [frozen,setFrozen]=useState(true),[reserve,setReserve]=useState(false),[message,setMessage]=useState('')
 const active=reserve?enemy.reserve:enemy.equipment
 const main=inv&&instance(inv,mainSlot),off=inv&&instance(inv,offSlot)
 const mainKey=main?baseKey(main.definition):inv?'fist':undefined
 const aliases:Record<string,Spawn['kit']>={melee_1h:'sword',melee_2h:'greatsword',great_axe:'heavy',great_hammer:'smash',staff_1h:'staff1',dual_dagger:'dual'}
 const kit=mainKey==='wand'&&off&&baseKey(off.definition)==='spellbook'?'spellbook':mainKey?(aliases[mainKey]??mainKey as Spawn['kit']):active?.kit
 const visual=active&&kit?enemy.visualLoadout(kit,inv??active.inv):undefined
 const speciesKey=enemy.config.species.toLowerCase()
 const supportedSkills=humanoidSkills.filter(skill=>skill.weapon===visual?.weapon&&skill.clips[speciesKey])
 const selectedSkill=action.startsWith('skill:')?supportedSkills.find(skill=>skill.id===action.slice(6)):undefined
 const skillKey=selectedSkill&&'skill-'+speciesKey+'-'+selectedSkill.id
 const dodgeName=action.startsWith('dodge:')?speciesKey+'_'+action.slice(6):undefined
 const specialPose=visual&&(selectedSkill&&skillKey?{
  key:hasModularBody(skillKey)?skillKey:visual.key,
  action:hasModularBody(skillKey)?'':visual.atlas.basic??enemy.attackProfile,
  count:selectedSkill.clips[speciesKey]!.ms.length,
 }:dodgeName?{key:'dodge-'+dodgeName,action:dodgeName,count:10}:undefined)
 useEffect(()=>()=>{visualPreview.delete(enemy)},[enemy])
 useEffect(()=>{
  if(!inv||!visual)return
  let live=true
  Promise.all([loadEnemyGear(inv),loadModularBody(specialPose?.key??visual.key)]).then(()=>{
   if(live)visualPreview.set(enemy,{inv,action:frozen?action:undefined,frame:frozen?frame:undefined,facing,anchors,pose:frozen?specialPose:undefined,visual:frozen?visual:undefined})
  }).catch(()=>{if(live)setMessage('Could not load this equipment artwork.')})
  return ()=>{live=false}
 },[enemy,inv,action,frame,facing,anchors,frozen,visual?.key])
 if(!active||!visual)return null
 const index=bagSize+slot
 const choices=Object.entries(catalog).filter(([,d])=>fits(d,index))
 const selected=choices.some(([id])=>id===key)?key:choices[0]?.[0]
 const count=specialPose?.count??visual.atlas.states[action]?.ms.length??1
 function change(remove:boolean){
  if(!active)return
  const current=inv??active.inv
  const positions=current.positions.slice()
  const items=current.items.filter(item=>item.id!==positions[index])
  positions[index]=null
  if(!remove&&selected){
   const d=catalog[selected]
   try{
    const item=createInstance('preview-'+crypto.randomUUID(),selected,d,{material})
    items.push(item);positions[index]=item.id
   }catch(error){setMessage((error as Error).message);return}
  }
  const next={...current,items,positions}
  const equippedOff=instance(next,offSlot)
  const equippedMain=instance(next,mainSlot)
  if(equippedOff&&!compatibleOff(equippedMain?.definition,catalog[equippedOff.definition])){
   setMessage('This off-hand is incompatible with the main-hand.');return
  }
  if(index===mainSlot||index===offSlot){setAction('idle');setFrame(0)}
  setMessage('')
  setInv(next)
 }
 return <details><summary>Modular equipment preview</summary>
  <div className="enemy-grid">
   <button onClick={()=>setInv({...active.inv})}>Preview equipped items</button>
   <button onClick={()=>{setAction("idle");setFrame(0);setInv({...active.inv,items:[],positions:active.inv.positions.map(()=>null)})}}>Preview bare body</button>
   <button onClick={()=>{visualPreview.delete(enemy);setInv(undefined)}}>Return to live equipment</button>
   <label>Preview loadout<select value={reserve?'reserve':'active'} onChange={e=>{
    const next=e.target.value==='reserve'
    setReserve(next);setInv({...(next?enemy.reserve!:enemy.equipment!).inv});setAction('idle');setFrame(0)
   }}><option value="active">Active</option>{enemy.reserve&&<option value="reserve">Reserve</option>}</select></label>
   <label>Preview slot<select value={slot} onChange={e=>setSlot(+e.target.value)}>{slots.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
   <label>Preview item<select value={selected??''} onChange={e=>setKey(e.target.value)}>{choices.map(([id,d])=><option key={id} value={id}>{d.name}</option>)}</select></label>
   <label>Preview material<select value={material} onChange={e=>setMaterial(e.target.value as Material)}>{Object.keys(materials).map(m=><option key={m}>{m}</option>)}</select></label>
   <button disabled={!selected} onClick={()=>change(false)}>Equip preview item</button>
   <button onClick={()=>change(true)}>Remove preview item</button>
   <button disabled={index===mainSlot||index===offSlot||!instance(enemy.equipment!.inv,index)} onClick={()=>{
    const item=instance(enemy.equipment!.inv,index)
    if(item)enemy.removeArmorOrAccessory(item.id)
   }}>Remove live armor or accessory</button>
   <label>Preview animation<select value={action} onChange={e=>{setAction(e.target.value);setFrame(0)}}>{Object.keys(visual.atlas.states).map(name=><option key={name}>{name}</option>)}
    {supportedSkills.map(skill=><option key={skill.id} value={"skill:"+skill.id}>{skill.id}</option>)}
    <option value="dodge:forward">Dodge forward</option><option value="dodge:backward">Dodge backward</option>
   </select></label>
   <label>Freeze preview<input type="checkbox" checked={frozen} onChange={e=>setFrozen(e.target.checked)}/></label>
   <button onClick={()=>{setFrozen(true);setFrame((frame+count-1)%count)}}>Previous frame</button>
   <button onClick={()=>{setFrozen(true);setFrame((frame+1)%count)}}>Next frame</button>
   <label>Preview facing<select aria-label="Preview facing" value={facing} onChange={e=>setFacing(+e.target.value)}><option value={1}>Right</option><option value={-1}>Left</option></select></label>
   <label>Attachment points<input type="checkbox" checked={anchors} onChange={e=>setAnchors(e.target.checked)}/></label>
  </div>
  <div>Frame {frame+1} / {count}</div>
  {message&&<output>{message}</output>}
 </details>
}
function EquipmentInspection({enemy}:{enemy:Enemy}){
 const generated=enemy.equipment
 if(!generated)return <p>No generated equipment.</p>
 const {inv,seed}=generated
 const weight=weights(inv,enemy.stats,false)
 const stats=['maxHealth','maxMana','maxStamina','physicalDefense','movementMultiplier','criticalChance','criticalDamage','knockbackResistance'] as const
 return <>
    {enemy.primary&&<WeaponLoadout label={enemy.activeLoadout===0?'Primary · Active':'Primary'} inv={enemy.primary.inv}/>}
  {enemy.reserve&&<WeaponLoadout label={enemy.activeLoadout===1?'Reserve · Active':'Reserve'} inv={enemy.reserve.inv}/>}
  <div>{enemy.switching?'Switching':'Ready'} · Cooldown {Math.ceil(Math.max(0,enemy.switchUntil-enemy.now))} ms · {enemy.switchReason||'No switch yet'}</div>
  <div>Seed {seed} · Weight {enemy.carriedWeight} / {weight.capacity} · Attack {enemy.damage.toFixed(1)}</div>
  <div>Natural → Equipped</div>
  <ul>{stats.map(key=><li key={key}>{key} {enemy.naturalStats[key].toFixed(2)} → {enemy.stats[key].toFixed(2)}</li>)}
   {Object.entries(enemy.stats.attributes).map(([key,value])=><li key={key}>{key} {enemy.naturalStats.attributes[key as keyof typeof enemy.stats.attributes]} → {value}</li>)}
  </ul>
  {slots.map((slot,i)=>{
   const item=instance(inv,bagSize+i)
   if(!item)return <div key={slot}>{slot} · Empty</div>
   const d=catalog[item.definition]
   const icon=equipmentIcons["../assets/inventory/item-"+itemArt(item)+".png"]
   return <details key={item.id}><summary>{icon&&<img width={24} height={24} src={icon} alt="" style={{imageRendering:"pixelated",verticalAlign:"middle"}}/>} {slot} · {d.name.replace(/^Iron /,item.material+' ')} · {item.material} {item.grade} · {item.rarity}</summary>
    <div>{item.definition} · {item.id}</div>
    <div>Level {item.requiredLevel} · Durability {item.durability ?? '∞'} / {item.maxDurability ?? '∞'} · Weight {d.weight}</div>
    <div>Properties {[...item.properties,...item.enchantments??[]].map(p=>p.id+' '+p.value).join(', ')||'None'}</div>
    {item.set&&<div>Set {d.group} · {item.set.size} pieces</div>}
    {item.trait&&<div>Trait {JSON.stringify(item.trait)}</div>}
   </details>
  })}
 </>
}
function Controls({m}:{m:EnemyManager}){
 "use no memo"
 useStoreData(s=>Math.floor(s.enemyTick/100))
 const [c,set]=useState(green),[count,number]=useState(3),[side,position]=useState('Auto')
 const [tier,selectTier]=useState(2)
 const [solo,isolate]=useState(false)
 const [randomGear,setRandomGear]=useState(false),[seed,setSeed]=useState(1),[reserve,setReserve]=useState(true)
 const [groupName,setGroupName]=useState(''), serial=useRef(0)
 const profiles=c.species==='Slime'?colors:c.species==='Dragon'?['Fire Dragon']:classes
 const selected=m.list.find(e=>e.id===m.selected)
 function spawn(group:Spawn[],test='',id?:string,equipmentSeed?:number,forceReserve=false){
  if(solo){
   m.clear()
   group=[group.find(item=>item.tier===tier)??group[0]]
  }
  const half=Number.isFinite(m.halfWidth)?Math.max(0,m.halfWidth):0
  const playerX=Number.isFinite(m.playerX)?m.playerX:0
  for(const [i,config] of group.entries()){
   const dragon=config.species==='Dragon'
   const limit=Math.max(1,half-(dragon?230:55))
   const start=test==='Dragon rear'?130:dragon?310:config.kit==='bow'?200:100
   const sign=side==='Left'?-1:side==='Right'?1:i%2?-1:1
   const candidates:number[]=[]
   const stride=dragon?200:50
   const slots=Math.min(512,Math.floor((2*half-start)/stride)+1)
   for(let j=0;j<slots;j++){
    const d=start+j*stride
    candidates.push(playerX+sign*d)
    if(side==='Auto')candidates.push(playerX-sign*d)
   }
   const x=candidates.find(v=>Math.abs(v)<limit&&m.list.every(e=>Math.abs(e.x-v)>e.radius+24))
   const e=m.spawn({...config,groupId:id??config.groupId,tier:config.tier??tier,reserve:forceReserve||reserve,forceReserve,equipmentSeed:equipmentSeed===undefined?config.equipmentSeed:(equipmentSeed+i)>>>0},x??Math.max(-limit,Math.min(limit,playerX+sign*(start+60*i))),true)
   if(test==='Dragon rear')e.facing*=-1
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
   <button onClick={()=>spawn([c],undefined,undefined,randomGear?seed:undefined)}>Spawn Enemy</button><button onClick={()=>spawn(Array(count).fill(c),undefined,undefined,randomGear?seed:undefined)}>Spawn Group</button>
  </div>
  <details><summary>Equipment Generation</summary>
   <div className="enemy-grid">
    <label><input type="checkbox" checked={randomGear} onChange={e=>setRandomGear(e.target.checked)}/>Random equipment for manual spawn</label>
    <label>Generation seed<input type="number" min="0" max="4294967295" value={seed} onChange={e=>setSeed(+e.target.value>>>0)}/></label>
    <button onClick={()=>spawn([c],undefined,undefined,seed)}>Generate equipment</button>
    <button disabled={!selected?.developer} onClick={()=>{
     if(!selected?.developer)return
     m.remove(selected.id)
     const replacement=m.spawn({...selected.config,equipmentSeed:seed,reserve},selected.home,true)
     m.selected=replacement.id
    }}>Regenerate equipment</button>
   </div>
   <div className="enemy-grid">
    <label><input type="checkbox" checked={reserve} onChange={e=>setReserve(e.target.checked)}/>Generate reserve loadout</label>
    <label><input type="checkbox" checked={m.tacticalSwitching} onChange={e=>{m.tacticalSwitching=e.target.checked;useStoreData.setState({enemyTick:-performance.now()})}}/>Tactical switching</label>
    <button disabled={!selected?.developer||!selected.reserve||selected.switching} onClick={()=>selected?.requestSwitch('Manual test')}>Switch selected weapon</button>
   </div>
   <div>Transition {switchTiming.duration} ms · Cooldown {switchTiming.cooldown} ms</div>
   <div className="enemy-grid">{(['Warrior','Archer','Mage','Defender','Berserker','Marksman','Shaman'] as const).map((profile,i)=>
    <button key={profile} onClick={()=>spawn([{...spec(i<3?'Goblin':'Orc',profile,25,'Elite'),tier:4}],'',undefined,seed,true)}>{i<3?'Goblin':'Orc'} {profile} switch</button>)}
    <button onClick={()=>spawn([3,4,5].map((tier,i)=>({...spec(i===1?'Orc':'Goblin',['Archer','Defender','Mage'][i],25,'Elite'),tier})),'',undefined,seed,true)}>Mixed Tier 3–5 switching</button>
   </div>
   {selected&&<EquipmentInspection enemy={selected}/>}
   <EnemyEffectLab manager={m} enemy={selected}/>
   <EnemyDurabilityLab manager={m} enemy={selected}/>
   {selected?.developer&&selected.equipment&&<VisualEquipmentTest key={selected.id} enemy={selected}/>}
  </details>
  <details open><summary>Group Coordination</summary>
   <div className="enemy-grid">
    <label><input type="checkbox" checked={m.groupCoordination} onChange={e=>{
     m.groupCoordination=e.target.checked;m.resetGroup();useStoreData.setState({enemyTick:-performance.now()})
    }}/>Enable coordination</label>
    <label>Group ID<input type="text" value={groupName} maxLength={24} onChange={e=>setGroupName(e.target.value)}/></label>
    <button onClick={()=>spawn(Array(count).fill(c),'',groupName.trim()||'group-'+ ++serial.current)}>Spawn coordinated group</button>
    <button onClick={()=>{m.resetGroup(selected);useStoreData.setState({enemyTick:-performance.now()})}}>Reset group behavior</button>
   </div>
   <div className="enemy-grid">{Object.entries(groupPresets).map(([name,groups])=><button key={name} onClick={()=>{
    const batch=++serial.current
    for(const [index,group] of groups.entries())spawn(group,name,'preset-'+batch+'-'+(index+1))
   }}>{name}</button>)}</div>
  </details>
  <details open><summary>Quick tests</summary><div className="enemy-grid">{Object.entries(presets).map(([name,group])=><button key={name} onClick={()=>spawn(group,name)}>{name}</button>)}</div></details>
  <label>Inspector · {m.list.length} alive / fading<select value={m.selected} onChange={e=>m.selected=+e.target.value}><option value={0}>Automatic HUD</option>{m.list.map(e=><option key={e.id} value={e.id}>#{e.id} T{e.tier} {e.name}</option>)}</select></label>
  {selected&&inspect(selected,m)}
  <details><summary>Species Skill tests</summary>
   <button onClick={()=>spawn(colors.map(color=>spec('Slime',color,c.level,c.rank)))}>All Slime variants</button>
   <button onClick={()=>spawn([spec('Slime','Pink',c.level,c.rank),spec('Slime','Green',c.level,c.rank)],'Pink support')}>Pink healing group</button>
   <button onClick={()=>spawn([spec('Slime','Black',c.level,c.rank)],'Black drain')}>Black Life Absorption</button>
   <button onClick={()=>spawn(['Blue','Red','Purple','Cyan'].map(color=>spec('Slime',color,c.level,c.rank)))}>Mixed elemental Slimes</button>
   <button onClick={()=>spawn([1,2,3,4,5].map(tier=>({...spec('Slime','Yellow',c.level,c.rank),tier})))}>Slime Tier comparison</button>
   <button onClick={()=>spawn([spec('Dragon','Fire Dragon',c.level,c.rank)])}>Fire Dragon combat</button>
   <button onClick={()=>spawn([spec('Dragon','Fire Dragon',c.level,c.rank)],'Dragon Breath')}>Fire Breath range</button>
   <button onClick={()=>spawn([spec('Dragon','Fire Dragon',c.level,c.rank)],'Dragon rear')}>Dragon rear approach</button>
   {selected&&m.naturalSkills(selected).map(d=><p key={d.action}>
    {d.name} · {d.range}px · {d.mana} MP · {d.stamina} ST
    <button disabled={d.action==='passive'} onClick={()=>m.manualSkill(selected.id,d.action)}>Cast</button>
   </p>)}
   {selected&&m.naturalSkills(selected).length>0&&<div>
    <small>{selected.naturalReason} · cooldown {Math.ceil(Math.max(selected.naturalCooldown,selected.healDelay))} ms</small>
    <button onClick={()=>m.resetSkillTest(selected.id)}>Restore resources and cooldowns</button>
    <button disabled={!selected.naturalCast&&!selected.cast} onClick={()=>{
     selected.cast=0;selected.healing=undefined;selected.play('idle','Idle');selected.naturalReason='Interrupted'
    }}>Interrupt species cast</button>
   </div>}
  </details>
  <details><summary>Class Skill presets</summary>
   <div className="enemy-grid">{classes.map(profile=><button key={profile} onClick={()=>{
    const actor=c.species==='Orc'?'Orc':'Goblin'
    const choice=spec(actor,profile,Math.max(1,c.level),'Elite')
    spawn([{...choice,element:c.element,tier}])
   }}>{profile}</button>)}</div>
  </details>
  <details><summary>Humanoid Skills</summary>
   <label><input type="checkbox" checked={m.autoSkills} onChange={event=>{m.autoSkills=event.target.checked}}/> Automatic skills</label>
   <label><input type="checkbox" checked={m.skillTest.ignoreResources} onChange={event=>{m.skillTest.ignoreResources=event.target.checked}}/> Ignore resource costs</label>
   <label><input type="checkbox" checked={m.skillTest.ignoreCooldown} onChange={event=>{m.skillTest.ignoreCooldown=event.target.checked}}/> Ignore cooldown</label>
   <label><input type="checkbox" checked={m.skillTest.showGeometry} onChange={event=>{m.skillTest.showGeometry=event.target.checked}}/> Show skill geometry</label>
   {selected?.magicCost? <div>
    <strong>Basic Magic Attack</strong> · {selected.weapon} · {selected.attackProfile} · {selected.magicCost} MP · {selected.skill?'Class Skill':selected.attacking?'Casting basic magic':'Ready or moving'}
    <div>Mana {Math.floor(selected.mp)} / {selected.stats.maxMana} · target {selected.target?'Player':'—'}</div>
    <div>Basic attempts / casts {selected.magicLog.basicAttempts} / {selected.magicLog.basicCasts} · automatic Class Skill attempts / casts {selected.magicLog.skillAttempts} / {selected.magicLog.skillCasts}</div>
    <div>Projectile releases {selected.magicLog.projectiles} · damage events {selected.magicLog.damage} · healing events {selected.magicLog.heals}</div>
   </div>:null}
   {selected?.developer&&<>
    <button onClick={()=>m.resetSkillTest(m.selected)}>Reset skill cooldowns and resources</button>
    <button onClick={()=>selected.disabledSkills.clear()}>Enable all skills</button>
    <button onClick={()=>{selected.mp=0}}>Low Mana</button>
    <button onClick={()=>{selected.stamina=0}}>Low Stamina</button>
    <button disabled={!selected.skill} onClick={()=>selected.cancelSkill()}>Interrupt cast</button>
    <button disabled={selected.weapon!=='crossbow'} onClick={()=>{selected.reloadUntil=m.time+850}}>Test reload</button>
    <button onClick={()=>{selected.hp=Math.min(selected.hp,Math.floor(selected.stats.maxHealth*.55));selected.hpDelay=5000}}>Wound selected enemy</button>
    <label>Selected element<select value={selected.elemental??''} onChange={event=>{selected.config.element=(event.target.value||undefined) as ElementId|undefined}}>
     <option value="">None</option>{elements.map(el=><option key={el}>{el}</option>)}
    </select></label>
    {selected.skillDecision&&<p>{selected.skillDecision.id} · {selected.skillDecision.reason}
     {selected.skillDecision.score!==undefined?' · utility '+selected.skillDecision.score.toFixed(1):''}</p>}
   </>}
   <label>Spawn element<select value={c.element??''} onChange={event=>set({...c,element:(event.target.value||undefined) as ElementId|undefined})}>
    <option value="">None</option>{elements.map(el=><option key={el}>{el}</option>)}
   </select></label>
   {humanoidSkills.filter(d=>d.classId===(selected?.config.profile??c.profile)).map(d=>{
    const enemy=selected?.developer?selected:undefined
    const active=enemy?.skill?.definition.id===d.id?enemy.skill:undefined
    const clip=active&&enemy?.skillClip
    const rejection=enemy?m.skillRejection(enemy,d.id):'Select a developer enemy'
    const target=active?.ally?'Enemy #'+active.ally.id:d.target
    return <section className="enemy-inspect" key={d.id}>
     <strong>{d.name}</strong> <small>{d.id} · {d.classId} · {d.weapon}{enemy?.skills.owns(d.id)?' · Owned':''}</small>
     <div>{d.mp} MP · {d.stamina} ST · {d.cooldown/1000}s cooldown · range {d.geometry.rangePx}px</div>
     <div>{d.multiplier?(d.id.startsWith('mage.elemental_')?enemy?.elemental??'Element needed':'Physical'):'Utility'} · cast {d.release} ms · recovery ends {d.duration} ms</div>
     <div>{d.profile==='P'?'Interruptible until release; in-flight projectile survives':'Interruptible on incapacitation'} · {target}</div>
     {enemy&&<div>Remaining cooldown {Math.ceil(enemy.skills.cooldownRemaining(d.id,m.time))} ms</div>}
     {active&&clip&&<div>Elapsed {Math.floor(active.elapsed)} ms · frame {skillFrame(clip,active.elapsed)+1} · hit windows connected {active.hit.size}</div>}
     <label><input type="checkbox" disabled={!enemy} checked={!!enemy&&!enemy.disabledSkills.has(d.id)} onChange={event=>{
      if(!enemy)return
      if(event.target.checked)enemy.disabledSkills.delete(d.id);else enemy.disabledSkills.add(d.id)
     }}/> Enabled</label>
     <button disabled={!!rejection} onClick={()=>enemy&&m.manualSkill(enemy.id,d.id)}>Cast</button>
     {rejection&&<small> {rejection}</small>}
    </section>
   })}
  </details>
  {m.showState&&<section className="enemy-inspect">
   <div>Combat step {m.devFrameMs.toFixed(1)} ms · projectiles {m.devProjectileCount} · pools {m.poisonPools.length} · impact effects {m.skillImpacts.length}</div>
   <div>Committed skills {m.list.filter(e=>e.skill||e.naturalCast||e.cast).length}</div>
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
