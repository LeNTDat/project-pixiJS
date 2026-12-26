import test from 'node:test'
import assert from 'node:assert/strict'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {createInstance} from '../src/pixi/equipmentData.ts'
import {bagSize,catalog,fits,instance,slots} from '../src/pixi/inventory.ts'
import {enemyStats} from '../src/pixi/enemyStats.ts'
import {powers,sets,traits} from '../src/pixi/content.ts'
import {Effects} from '../src/pixi/status.ts'
import {deferredEnemyTraits,usableEnemyModifiers} from '../src/pixi/enemyPowers.ts'

const fighter={x:0,y:0,height:89,guard:'none',rollMs:-1,facing:1}
function setup(extra={}){
 const m=new EnemyManager()
 const e=m.spawn({species:'Goblin',profile:'Warrior',level:40,rank:'Elite',tier:4,kit:'sword',equipmentSeed:31,reserve:false,...extra},35,true)
 m.effectTarget={fighter,hp:100,stats:enemyStats('Orc','Warrior',1,'Normal'),effects:new Effects()}
 e.target=true
 return {e,m}
}
function equip(e,keys){
 const inv=e.equipment.inv
 inv.items=[]
 inv.positions.fill(null)
 for(const key of keys){
  const at=slots.findIndex((_,i)=>!inv.positions[i+bagSize]&&fits(catalog[key],i+bagSize))
  assert.notEqual(at,-1,key)
  const item=createInstance('test-'+at,key,catalog[key],key==='Chest'?{rarity:'LEGENDARY'}:{})
  inv.items.push(item);inv.positions[at+bagSize]=item.id
 }
 e.refreshEquipment()
}
const lethal={id:1,owner:'player',type:'physical',hit:new Set(),raw:1000000}
test('shared registry recognizes all trait IDs and applies active, sealed and awakened on equipped instances',()=>{
 assert.equal(Object.keys(traits).length,79)
 assert.ok(Object.keys(deferredEnemyTraits).every(key=>traits[key]))
 const {e}=setup()
 equip(e,['Chest'])
 const item=instance(e.equipment.inv,bagSize+slots.indexOf('Chest'))
 for(const state of ['SEALED','ACTIVE','AWAKENED']){
  item.trait={id:'LT53',state,progress:0}
  e.refreshEquipment()
  assert.equal(e.power.val(53,2000,2500),state==='SEALED'?0:state==='ACTIVE'?2000:2500)
  assert.equal(item.trait.progress,0)
 }
 assert.equal(usableEnemyModifiers({LT01:1,'LT01+':1,LT53:1}).LT01,undefined)
})
test('all Sets count unique active pieces and removing one immediately deactivates its resonance',()=>{
 for(const set of sets){
  const {e}=setup()
  equip(e,set.pieces.map(piece=>piece.id))
  assert.equal(e.gearBonus.pieces[set.id].length,set.pieces.length)
  assert.equal(e.power.full(set.id),true)
  const piece=e.equipment.inv.items.find(item=>!['Main hand','Off-hand'].includes(catalog[item.definition].slot))
  if(piece){
   assert.ok(e.removeArmorOrAccessory(piece.id))
   assert.equal(e.power.full(set.id),false)
  }
 }
})
test('five resonances retain catalog cooldowns and independent combat owner states',()=>{
 const cds=[300,120,90,60,75]
 assert.deepEqual(powers.map(p=>p.cd),cds)
 for(let id=1;id<=5;id++){
  const {e,m}=setup()
  equip(e,sets[id-1].pieces.map(piece=>piece.id))
  e.hp=e.stats.maxHealth;e.mp=e.stats.maxMana;e.stamina=e.stats.maxStamina
  if(id===1)m.damage(e,{...lethal},'fist',0)
  else if(id===5){e.hp=e.stats.maxHealth*.3;e.power.survive()}
  else assert.ok(m.activateEquipment(e,true))
  assert.ok(e.alive)
  assert.equal(e.power.mode,id)
  assert.equal(e.power.cooldown['R'+id],cds[id-1]*1000)
  assert.equal(m.activateEquipment(e,true),false)
  const other=m.spawn(e.config,80,true)
  assert.equal(other.power.cooldown['R'+id],undefined)
 }
})
test('Second Life consumes a single lethal event and stays on cooldown after equipment changes',()=>{
 const {e,m}=setup()
 equip(e,['Chest'])
 const item=e.equipment.inv.items[0]
 item.trait={id:'LT53',state:'AWAKENED',progress:0}
 e.refreshEquipment()
 m.damage(e,{...lethal},'fist',0)
 assert.equal(e.hp,1)
 assert.equal(e.power.cooldown.life,180000)
 assert.equal(e.power.until.lifeGuard,2500)
 assert.equal(e.equipment.inv.items[0],item)
 e.removeArmorOrAccessory(item.id)
 assert.equal(e.power.invulnerable,false)
 assert.equal(e.power.cooldown.life,180000)
 m.damage(e,{...lethal,id:2},'fist',0)
 assert.equal(e.hp,0)
 assert.equal(e.equipmentHistory.filter(r=>r.event==='Second Life').length,1)
})
test('confirmed outcomes and modifiers use actual resources, with no rank reapplication',()=>{
 const {e,m}=setup({modifiers:['EM07','EM08','EM09','EM09','EM11','EM02']})
 const base=setup().e
 assert.equal(e.stats.maxHealth,Math.round(base.stats.maxHealth*1.3))
 assert.equal(e.stats.maxStamina,Math.round(base.stats.maxStamina*1.2))
 assert.ok(Math.abs(e.stats.regen-base.stats.regen*1.15)<1e-8)
 assert.equal(e.stats.res.fire,base.stats.res.fire+15)
 e.power.sync({UT04:1})
 e.stamina=10;e.dodgeTime=100;m.rng=()=>.5
 m.damage(e,{...lethal},'fist',0)
 assert.equal(e.stamina,25)
 m.damage(e,{...lethal,id:2},'fist',0)
 assert.equal(e.stamina,25)
})

test('reserve Trait is inactive until commit and the owner cooldown survives swapping back',()=>{
 const {e}=setup({profile:'Archer',kit:'bow',forceReserve:true,reserve:true})
 const dagger=e.reserve.inv.items.find(item=>item.definition==='dagger')
 dagger.rarity='LEGENDARY';dagger.trait={id:'LT10',state:'ACTIVE',progress:0}
 assert.equal(e.power.has(10),false)
 assert.ok(e.requestSwitch('Reserve test'))
 e.now=249;e.advanceSwitch()
 assert.equal(e.power.has(10),false)
 e.now=250;e.advanceSwitch()
 assert.equal(e.power.has(10),true)
 e.power.ready('siphon',1000)
 e.now=500;e.advanceSwitch()
 e.now=e.switchUntil
 assert.ok(e.requestSwitch('Primary test'))
 e.now+=500;e.advanceSwitch()
 assert.equal(e.power.has(10),false)
 assert.equal(e.power.cooldown.siphon,1000)
 assert.equal(dagger.trait.state,'ACTIVE')
})
test('only equipped Set items self-repair on the existing 30-second boundary',()=>{
 const {e,m}=setup({profile:'Archer',kit:'bow',forceReserve:true,reserve:true})
 equip(e,['set9_bow','set9_arrow_quiver'])
 const item=e.equipment.inv.items[0]
 item.durability=item.maxDurability-3
 item.repairMs=29999
 m.ai=false
 m.step(16,fighter,500)
 assert.equal(item.durability,item.maxDurability-2)
 assert.equal(item.repairMs,15)
 assert.equal(e.equipment.inv.items[0],item)
})