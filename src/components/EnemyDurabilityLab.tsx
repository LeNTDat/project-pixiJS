import {useState} from 'react'
import {createInstance,type Rarity} from '../pixi/equipmentData'
import {correctEnemyLoad,generateEnemyEquipment} from '../pixi/enemyEquipment'
import {bagSize,catalog,instance,mainSlot,offSlot,slots,type Inventory} from '../pixi/inventory'
import type {Enemy,EnemyManager} from '../pixi/enemies'
import type {Spawn} from '../pixi/enemyStats'

const presets=[
 'Low-durability Goblin Warrior','Nearly broken Orc Defender shield',
 'Legendary half-rate wear','Set self-repair','Partial Set losing a piece',
 'Destroy active weapon with reserve','Destroy active weapon without reserve',
 'Overweight Tier 1','Overweight Tier 5','Reinforced comparison',
]

function install(inv:Inventory,slot:number,key:string,owner:number,rarity?:Rarity){
 const item=createInstance('durability-'+owner+'-'+slot,key,catalog[key],{rarity})
 inv.items=inv.items.filter(i=>i.id!==inv.positions[slot])
 inv.items.push(item)
 inv.positions[slot]=item.id
 return item
}

export function EnemyDurabilityLab({manager,enemy}:{manager:EnemyManager;enemy?:Enemy}){
 const [store,setStore]=useState<'active'|'inactive'>('active'),[slot,setSlot]=useState(mainSlot)
 const [value,setValue]=useState(1),[event,setEvent]=useState<'weapon'|'armor'|'shield'>('weapon')
 const [note,setNote]=useState('')
 const inactive=enemy?.activeLoadout===1?enemy.primary:enemy?.reserve
 const inv=store==='active'?enemy?.equipment?.inv:inactive?.inv
 const item=inv&&instance(inv,slot)
 const load=enemy?.loadRecognition
 async function preset(index:number){
  const defender=index===1||index===7||index===8
  const heavyFixture=index===7||index===8
  const caster:Spawn={species:index===1?'Orc':'Goblin',profile:defender?'Defender':'Warrior',
   kit:'sword',tier:5,level:heavyFixture?1:30,rank:heavyFixture?'Boss':'Elite',reserve:index===5||heavyFixture,forceReserve:index===5||heavyFixture}
  let seed=0
  for(;seed<250;seed++){
   const gear=generateEnemyEquipment(caster,'fixture-probe',seed)
   if(gear?.kit===(heavyFixture?'hammer':'sword'))break
  }
  const e=manager.spawn({...caster,equipmentSeed:seed},manager.playerX+85,true)
  const live=e.primary!.inv
  if(heavyFixture){
   install(live,mainSlot,'hammer',e.id)
   install(live,offSlot,'big_shield',e.id)
   e.primary!.kit='hammer'
   for(const [i,gearSlot] of slots.entries()){
    if(i+bagSize===mainSlot||i+bagSize===offSlot)continue
    install(live,bagSize+i,gearSlot.startsWith('Ring ')?'Ring':gearSlot,e.id)
   }
   const reserve=e.reserve!
   install(reserve.inv,mainSlot,'melee_1h',e.id)
   install(reserve.inv,offSlot,'shield',e.id)
   reserve.kit='sword'
   if(index===7)e.changeTier(1)
   e.loadRecognition=correctEnemyLoad(e.config,e.primary!,reserve)
   e.config.kit=e.primary!.kit
  }else if(index===1){
   const shield=install(live,offSlot,'shield',e.id)
   shield.durability=1
  }else if(index===2||index===9){
   const weapon=install(live,mainSlot,'melee_1h',e.id,'LEGENDARY')
   weapon.durability=10
   if(index===9)weapon.trait={id:'CT06',state:'ACTIVE',progress:0}
  }else if(index===3||index===4){
   for(const [i,part] of ['Head','Chest','Legs','Feet'].entries()){
    const setItem=install(live,bagSize+i,'set4_'+part,e.id)
    if(i===0){setItem.durability=index===3?2:1;setItem.repairMs=index===3?29000:0}
   }
  }else{
   const weapon=instance(live,mainSlot)
   if(weapon)weapon.durability=1
  }
  e.refreshEquipment()
  if(manager.prepare){
   e.ready=false
   try{await manager.prepare(e)}catch{manager.remove(e.id);setNote('Fixture artwork could not be loaded.');return}
   if(!e.removed)e.ready=true
  }
  manager.selected=e.id
  setSlot(index===1?offSlot:index===3||index===4?bagSize:mainSlot)
  setStore('active')
  setEvent(index===1?'shield':index===3||index===4?'armor':'weapon')
  setNote(presets[index])
 }
 return <details><summary>Durability and carried weight</summary>
  <div className="enemy-grid">
   {presets.map((name,i)=><button key={name} onClick={()=>void preset(i)}>{name}</button>)}
  </div>
  {note&&<output>{note}</output>}
  {enemy?.developer&&enemy.equipment&&<>
   <div>Carried {enemy.carriedWeight} / {enemy.stats.carryWeight} · {enemy.loadRatio>1?'Overweight':'Within capacity'} · Move ×{enemy.loadPenalty.move} · Stamina regen ×{enemy.loadPenalty.regen} · Dodge {enemy.loadPenalty.dodge||'Disabled'}</div>
   {load&&<div>Generation {(load.before*100).toFixed(1)}% → {(load.after*100).toFixed(1)}% · Recognition {load.recognized?'Yes':load.before>1?'No':'Not needed'} · {load.attempts} attempts · {load.replacements.join(', ')||'No replacement'}</div>}
   <div className="enemy-grid">
    <label>Condition loadout<select value={store} onChange={e=>setStore(e.target.value as typeof store)}><option value="active">Active</option><option value="inactive">Inactive reserve</option></select></label>
    <label>Condition slot<select aria-label="Condition slot" value={slot} onChange={e=>setSlot(+e.target.value)}>{slots.map((name,i)=><option key={name} value={i+bagSize}>{name}</option>)}</select></label>
    <label>Set durability<input type="number" min={0} value={value} onChange={e=>setValue(+e.target.value)}/></label>
    <button disabled={!item} onClick={()=>item&&enemy.setDurability(item.id,value,'Inspector')}>Apply durability</button>
    <button disabled={!item} onClick={()=>item&&enemy.setDurability(item.id,0,'Inspector destruction')}>Destroy selected equipment</button>
    <label>Wear event<select value={event} onChange={e=>setEvent(e.target.value as typeof event)}><option value="weapon">Weapon</option><option value="shield">Shield</option><option value="armor">Armor</option></select></label>
    <button onClick={()=>enemy.wear(event)}>Test active wear event</button>
   </div>
   {item&&<div>{catalog[item.definition].name} · {item.durability??'∞'}/{item.maxDurability??'∞'}{item.maxDurability&&item.durability!==null?' · '+(100*item.durability/item.maxDurability).toFixed(1)+'%':''} · Set timer {((item.repairMs??0)/1000).toFixed(1)}s{item.trait?.id==='CT06'?' · Reinforced '+item.trait.state:''}</div>}
   {[enemy.equipment.inv,inactive?.inv].map((loadout,i)=>loadout&&<div key={i}>{i?'Inactive':'Active'} hands · {[mainSlot,offSlot].map(at=>{
    const held=instance(loadout,at)
    return held?catalog[held.definition].name+' '+(held.durability??'∞')+'/'+(held.maxDurability??'∞'):'Empty'
   }).join(' · ')}</div>)}
   <ul>{enemy.wearHistory.slice(-8).reverse().map((row,i)=><li key={i}>{catalog[row.definition].name} · {row.event} · {+row.before.toFixed(3)} → {+row.after.toFixed(3)}</li>)}</ul>
  </>}
 </details>
}
