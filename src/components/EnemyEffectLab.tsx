import {useState} from 'react'
import {powers,sets,traits} from '../pixi/content'
import {createInstance} from '../pixi/equipmentData'
import {bagSize,baseKey,catalog,compatibleOff,fits,instance,mainSlot,slots} from '../pixi/inventory'
import {generateEnemyEquipment} from '../pixi/enemyEquipment'
import {deferredEnemyTraits} from '../pixi/enemyPowers'
import {kits,type Spawn} from '../pixi/enemyStats'
import type {Enemy,EnemyManager} from '../pixi/enemies'

const profiles:Record<number,string>={1:'Defender',2:'Shaman',8:'Defender',9:'Archer',10:'Mage',12:'Rogue',13:'Spearman',14:'Mage',15:'Knight'}
export function EnemyEffectLab({manager:m,enemy}:{manager:EnemyManager;enemy?:Enemy}){
 const [setId,setSetId]=useState(1),[mode,setMode]=useState('full')
 const [slot,setSlot]=useState(0),[trait,setTrait]=useState('CT01')
 const [state,setState]=useState<'ACTIVE'|'SEALED'|'AWAKENED'>('ACTIVE')
 const [reason,message]=useState(''),[modifier,setModifier]=useState('')
 const p=enemy?.power,inv=enemy?.equipment?.inv
 const worn=inv&&instance(inv,bagSize+slot)
 const defKey=worn&&baseKey(worn.definition)
 const options=Object.entries(traits).filter(([,data])=>!data.key||data.key===defKey)
 const selected=options.some(([id])=>id===trait)?trait:options[0]?.[0]
 async function spawnSet(){
  const spec=sets[setId-1],species=enemy?.config.species==='Orc'?'Orc':'Goblin',profile=profiles[setId]??'Warrior'
  const required=spec.pieces.find(piece=>catalog[piece.id]?.slot==='Main hand')?.key
  const off=spec.pieces.find(piece=>catalog[piece.id]?.slot==='Off-hand')
  const base:Spawn={species,profile,kit:kits(species,profile)[0],level:40,rank:'Boss',tier:4,element:'electric',reserve:mode==="switch"&&setId===9,forceReserve:mode==="switch"&&setId===9,modifiers:modifier?[modifier]:undefined}
  let seed=0
  for(;seed<200;seed++){
   const generated=generateEnemyEquipment(base,'fixture',seed)
   if(!generated)continue
   const main=instance(generated.inv,mainSlot)
   if(required&&(!main||baseKey(main.definition)!==required))continue
   if(off&&!compatibleOff(main?.definition,catalog[off.id]))continue
   break
  }
  if(seed===200){message('No compatible generated loadout.');return}
  const candidate=m.spawn({...base,equipmentSeed:seed},m.playerX+110,true)
  const target=candidate.equipment!.inv
  const pieces=mode==='partial'?spec.pieces.slice(0,Math.max(1,spec.pieces.length-1)):spec.pieces
  const used=new Set<number>()
  for(const piece of pieces){
   const d=catalog[piece.id]
   const index=slots.findIndex((_,i)=>!used.has(i)&&fits(d,i+bagSize))
   if(index<0)continue
   used.add(index)
   const position=index+bagSize,id=candidate.id+'-lab-set-'+index
   const prior=target.positions[position]
   target.items=target.items.filter(item=>item.id!==prior)
   target.items.push(createInstance(id,piece.id,d))
   target.positions[position]=id
  }
  if(mode==='mixed'||mode==='standard'){
   const index=bagSize
   target.items=target.items.filter(item=>item.id!==target.positions[index])
   const key=mode==='mixed'?(setId===3?'set4_Head':'set3_Head'):'Head'
   const head=createInstance(candidate.id+'-lab-mixed',key,catalog[key],{material:'Mithril'})
   target.items.push(head);target.positions[index]=head.id
  }
  candidate.refreshEquipment()
  candidate.hp=candidate.stats.maxHealth
  candidate.mp=candidate.stats.maxMana
  candidate.stamina=candidate.stats.maxStamina
  if(m.prepare){
   candidate.ready=false
   try{await m.prepare(candidate)}catch{m.remove(candidate.id);message('Could not prepare set artwork.');return}
   if(!candidate.removed)candidate.ready=true
  }
  m.selected=candidate.id
  message(spec.name)
 }
 async function traitFixture(id:string,traitState:typeof state){
  const candidate=m.spawn({species:'Goblin',profile:'Defender',kit:'sword',level:30,rank:'Elite',tier:4,equipmentSeed:9,
   reserve:false,modifiers:modifier?[modifier]:undefined},m.playerX+90,true)
  const target=candidate.equipment!.inv,index=bagSize+slots.indexOf('Chest')
  const item=createInstance(candidate.id+'-trait-chest','Chest',catalog.Chest,{rarity:'LEGENDARY'})
  item.trait={id,state:traitState,progress:0}
  target.items=target.items.filter(value=>value.id!==target.positions[index])
  target.positions[index]=item.id;target.items.push(item)
  candidate.refreshEquipment()
  if(m.prepare){
   candidate.ready=false
   try{await m.prepare(candidate)}catch{m.remove(candidate.id);message('Could not prepare Trait artwork.');return}
   if(!candidate.removed)candidate.ready=true
  }
  m.selected=candidate.id
  message(id+' '+traitState)
 }
 return <details><summary>Equipment effects</summary>
  <div className="enemy-grid">
   <label>Effect test Set<select value={setId} onChange={e=>setSetId(+e.target.value)}>{sets.map(set=><option key={set.id} value={set.id}>{set.name}</option>)}</select></label>
   <label>Set configuration<select value={mode} onChange={e=>{setMode(e.target.value);if(e.target.value==="switch")setSetId(9)}}><option value="full">Full</option><option value="partial">Partial</option><option value="mixed">Mixed Sets</option><option value="standard">Mixed with standard armor</option><option value="switch">Weapon threshold switch · Set 9</option></select></label>
   <label>Fixture modifier<select value={modifier} onChange={e=>setModifier(e.target.value)}><option value="">None</option>{Array.from({length:18},(_,i)=>"EM"+String(i+1).padStart(2,"0")).map(id=><option key={id}>{id}</option>)}</select></label>
   <button onClick={()=>void spawnSet()}>Spawn Set fixture</button>
   <button onClick={()=>void traitFixture('CT02','ACTIVE')}>Recovery fixture</button>
   <button onClick={()=>void traitFixture('UT04','ACTIVE')}>Adrenaline fixture</button>
   {(['ACTIVE','SEALED','AWAKENED'] as const).map(value=><button key={value} onClick={()=>void traitFixture('LT53',value)}>Second Life {value}</button>)}
   {enemy?.developer&&p&&<>
    <label>Trait item slot<select value={slot} onChange={e=>setSlot(+e.target.value)}>{slots.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
    <label>Effect Trait<select value={selected??''} onChange={e=>setTrait(e.target.value)}>{options.map(([id,t])=><option key={id} value={id}>{id} {t.name}</option>)}</select></label>
    <label>Trait state<select value={state} onChange={e=>setState(e.target.value as typeof state)}>{['ACTIVE','SEALED','AWAKENED'].map(value=><option key={value}>{value}</option>)}</select></label>
    <button disabled={!worn||!selected} onClick={()=>{
     if(!worn||!selected)return
     if(catalog[worn.definition].setId){message('Select a non-Set item for a Trait fixture.');return}
     const upgraded=worn.rarity==='LEGENDARY'?worn:createInstance(worn.id,worn.definition,catalog[worn.definition],{
      rarity:'LEGENDARY',grade:worn.grade,material:worn.material,requiredLevel:worn.requiredLevel,
     })
     upgraded.trait={id:selected,state,progress:0}
     Object.assign(worn,upgraded)
     enemy.refreshEquipment()
     message(deferredEnemyTraits[selected]??'Trait applied to the selected instance.')
    }}>Apply Trait</button>
    <button onClick={()=>message(m.activateEquipment(enemy,true)?'Activated':'Activation conditions not met.')}>Activate equipped resonance</button>
    <button disabled={!enemy.alive} onClick={()=>{enemy.hp=enemy.stats.maxHealth*.25;p.survive()}}>Test low HP threshold</button>
    <button onClick={()=>m.damage(enemy,{id:0,owner:'player',type:'physical',raw:1e7,hit:new Set()},'fist',enemy.x)}>Test lethal hit</button>
    <button onClick={()=>{p.pending=[];p.marks=[];p.until={};p.counts={};p.cooldown={};p.shield=p.absorbed=p.stored=p.retaliate=p.charge=0;p.resurrected=false;enemy.equipmentHistory=[]}}>Reset test effects</button>
   </>}
  </div>
  {reason&&<output>{reason}</output>}
  {enemy?.developer&&p&&<>
   <div>{worn?.trait?worn.trait.id+' '+worn.trait.state:'No Trait on selected item'}</div>
   <div>{p.power?powers[p.power-1].name+' eligible':'No complete resonance set'}{p.mode?' · Active':''}</div>
   {Object.entries(enemy.gearBonus?.pieces??{}).map(([id,pieces])=>{
    const set=sets[+id-1]
    return <div key={id}>{set.name} {pieces.length}/{set.pieces.length} · Thresholds {Object.keys(set.thresholds).filter(n=>+n<=pieces.length).join(', ')||'None'}</div>
   })}
   <div>Active effects {Object.keys(p.until).filter(key=>p.live(key)).join(', ')||'None'}</div>
   <div>Cooldowns {Object.entries(p.cooldown).filter(([,time])=>time>p.time).map(([name,time])=>name+' '+Math.ceil((time-p.time)/1000)+'s').join(', ')||'None'}</div>
   <div>Recent triggers {enemy.equipmentHistory.map(entry=>entry.event).join(', ')||'None'}</div>
  </>}
 </details>
}
