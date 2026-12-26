import test from 'node:test'
import assert from 'node:assert/strict'
import {EnemyManager,switchTiming} from '../src/pixi/enemies.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {createInstance} from '../src/pixi/equipmentData.ts'
import {bagSize,catalog,instance,mainSlot,offSlot,slots} from '../src/pixi/inventory.ts'
import {overweightPenalty,correctEnemyLoad,awarenessOdds} from '../src/pixi/enemyEquipment.ts'

const eye={x:0,y:0,height:89,guard:'none',rollMs:-1,facing:1}
function fixture(profile='Warrior',extra={},manager=new EnemyManager()){
 const e=manager.spawn({species:'Goblin',profile,kit:'sword',level:30,rank:'Boss',tier:5,equipmentSeed:3,reserve:false,...extra},40,true)
 return {e,m:manager}
}

function put(inv,slot,key,rarity='COMMON'){
 const prior=inv.positions[slot]
 const item=createInstance('test-'+slot,key,catalog[key],{rarity})
 inv.items=inv.items.filter(x=>x.id!==prior)
 inv.items.push(item)
 inv.positions[slot]=item.id
 return item
}
const swing=(raw=100)=>({id:1,owner:'player',type:'physical',raw,hit:new Set()})
const strike=(e,opts={})=>({source:e,action:e.attackProfile,x:40,y:-35,raw:12,cost:0,ranged:false,...opts})

test('shared wear applies fractional Legendary and active Reinforced once per combat token',()=>{
 const {e}=fixture()
 const worn=put(e.equipment.inv,mainSlot,'melee_1h','LEGENDARY')
 worn.trait={id:'CT06',state:'ACTIVE',progress:0}
 worn.durability=8;e.refreshEquipment()
 const token={}
 assert.equal(e.wear('weapon',token),true)
 assert.equal(worn.durability,7.6)
 assert.equal(e.wear('weapon',token),false)
 worn.trait.state='SEALED'
 assert.equal(e.wear('weapon',{}),true)
 assert.ok(Math.abs(worn.durability-7.1)<1e-9)
 worn.rarity='RUNES';worn.unbreakable=true
 assert.equal(e.wear('weapon',{}),false)
 assert.equal(e.setDurability(worn.id,0,'test'),false)
})

test('active main destruction keeps owner, cooldown, reserve identity and recoverable AI',()=>{
 const {e,m}=fixture('Archer',{kit:'bow',reserve:true,forceReserve:true})
 const active=instance(e.equipment.inv,mainSlot),reserve=instance(e.reserve.inv,mainSlot)
 const armor=e.equipment.inv.items.find(item=>!['Main hand','Off-hand'].includes(catalog[item.definition].slot))
 const before=e.carriedWeight
 e.switchUntil=1000
 e.setDurability(active.id,1,'fixture')
 assert.ok(e.wear('weapon',{}))
 assert.equal(e.weapon,undefined)
 assert.equal(e.switchUntil,1000)
 assert.equal(instance(e.primary.inv,mainSlot),undefined)
 assert.equal(instance(e.reserve.inv,mainSlot),reserve)
 assert.ok(e.carriedWeight<before)
 assert.ok(armor===undefined||e.equipment.inv.items.includes(armor))
 assert.equal(e.destroyedEquipment[0].id,active.id)
 assert.equal(m.list[0],e)
 assert.equal(e.requestSwitch('Cooldown still active'),false)
 for(let i=0;i<240;i++)m.step(16,eye,350)
 assert.equal(e.weapon,'dagger')
 assert.equal(instance(e.equipment.inv,mainSlot),reserve)
 assert.ok(e.switchUntil>1000+switchTiming.cooldown)
})

test('Brawler can use the authored fist fallback. Other classes with no reserve disengage',()=>{
 for(const profile of ['Brawler','Warrior']){
  const {e,m}=fixture(profile)
  const main=instance(e.equipment.inv,mainSlot)
  e.setDurability(main.id,0,'fixture')
  assert.equal(e.weapon,profile==='Brawler'?'fist':undefined)
  assert.equal(e.canSwitchEquipment,false)
  for(let i=0;i<60;i++)m.step(16,eye,350)
  assert.equal(instance(e.equipment.inv,mainSlot),undefined)
  assert.ok(Number.isFinite(e.x)&&e.frame<e.clip.ms.length)
 }
})

test('guard chips a shield once, perfect guard does not wear, and zero removes Block',()=>{
 const {e,m}=fixture('Defender')
 const shield=put(e.equipment.inv,offSlot,'shield')
 shield.durability=1;e.refreshEquipment()
 // Use the authored sword guard as a deterministic fixture.
 e.config.kit='sword';e.refreshEquipment()
 e.play('guard','Guard')
 e.frame=e.clip.guardActivation-1
 const origin=e.x+e.facing*20
 e.perfectAttempt=true
 m.damage(e,swing(), 'melee_1h',origin)
 assert.equal(shield.durability,1)
 e.perfectAttempt=false
 const attack=swing()
 m.damage(e,attack,'melee_1h',origin)
 m.damage(e,attack,'melee_1h',origin)
 assert.equal(shield.durability,0)
 assert.equal(e.shield,false)
 assert.equal(e.wearHistory.filter(row=>row.event==='shield').length,1)
})

test('released Enemy shots survive destruction while their echo wears nothing extra',()=>{
 const a=new Encounter(trainingDefaults,()=>{},()=>.5)
 const {e}=fixture('Archer',{kit:'bow'},a.enemies)
 const weapon=instance(e.equipment.inv,mainSlot)
 weapon.durability=1
 e.power.sync({LT27:1})
 a.enemyAttack(strike(e,{action:'attack_bow',ranged:true}),eye)
 assert.equal(a.shots.length,3)
 assert.equal(e.weapon,undefined)
 assert.equal(e.wearHistory.length,1)
 assert.equal(a.shots.filter(s=>s.secondary==='Multishot').length,2)
 assert.ok(a.shots.every(s=>Number.isFinite(s.raw)))
})

test('melee misses and dodges do not wear; a multi-hit action wears once',()=>{
 const a=new Encounter(trainingDefaults,()=>{},()=>.5)
 const {e}=fixture('Warrior',{},a.enemies)
 const weapon=instance(e.equipment.inv,mainSlot)
 const before=weapon.durability
 a.enemyAttack(strike(e),{...eye,rollMs:100})
 assert.equal(weapon.durability,before)
 a.enemyAttack(strike(e),eye)
 a.enemyAttack(strike(e),eye)
 assert.equal(weapon.durability,before-weapon.wear)
})

test('armor broken by a lethal hit is destroyed before self-repair or revive',()=>{
 const {e,m}=fixture()
 const head=put(e.equipment.inv,bagSize,'set4_Head')
 const armor=put(e.equipment.inv,bagSize+1,'Chest','LEGENDARY')
 armor.trait={id:'LT53',state:'ACTIVE',progress:0}
 // Remove the earlier armor slot so the shared priority chooses the chest.
 e.setDurability(head.id,0,'fixture')
 armor.durability=.5;e.refreshEquipment()
 assert.equal(e.power.has(53),true)
 m.damage(e,swing(1e7),'melee_1h',0)
 assert.equal(e.hp,0)
 assert.equal(e.power.has(53),false)
 assert.ok(e.destroyedEquipment.some(item=>item.id===armor.id))
 m.step(30001,eye,350)
 assert.equal(instance(e.equipment.inv,bagSize+1),undefined)
})

test('all Tiers share exact weight penalties and correction performs at most three attempts',()=>{
 assert.deepEqual(awarenessOdds,[0,.3,.6,.85,1])
 for(const [ratio,expected] of [[1,1],[1.2,1.15],[1.5,1.3],[2,0],[2.01,0]]){
  assert.equal(overweightPenalty(ratio).dodge,expected)
 }
 assert.equal(overweightPenalty(2).run,true)
 assert.equal(overweightPenalty(2.01).run,false)
 function laden(tier){
  const {e}=fixture('Defender',{level:1,reserve:true,forceReserve:true})
  const primary=e.primary,reserve=e.reserve
  const inv=primary.inv
  for(const [i,key] of slots.entries())if(key!=='Main hand'&&key!=='Off-hand'){
   put(inv,bagSize+i,key.startsWith('Ring')?'Ring':key)
  }
  put(inv,mainSlot,'hammer');put(inv,offSlot,'big_shield')
  put(reserve.inv,mainSlot,'melee_1h');put(reserve.inv,offSlot,'shield')
  primary.kit='hammer';reserve.kit='sword'
  return correctEnemyLoad({...e.config,tier},primary,reserve)
 }
 const a=laden(1),b=laden(5)
 assert.ok(a.before>1&&!a.recognized&&a.attempts===0)
 assert.ok(b.recognized&&b.after<b.before&&b.attempts<=3)
})

test('repair accrual splits at switch commit and inactive weapons keep their elapsed timers',()=>{
 const {e,m}=fixture('Archer',{kit:'bow',reserve:true,forceReserve:true})
 const active=put(e.primary.inv,mainSlot,'set9_bow','SET')
 const reserve=put(e.reserve.inv,mainSlot,'set12_dagger','SET')
 active.durability=2;active.repairMs=29800
 reserve.durability=2;reserve.repairMs=29700
 e.refreshEquipment()
 m.ai=false
 assert.ok(e.requestSwitch('Repair split fixture'))
 m.step(300,eye,350)
 assert.equal(e.activeLoadout,1)
 assert.equal(active.durability,3)
 assert.equal(active.repairMs,50)
 assert.equal(reserve.durability,2)
 assert.equal(reserve.repairMs,29750)
 m.step(300,eye,350)
 assert.equal(active.repairMs,50)
 assert.equal(reserve.durability,3)
 assert.equal(reserve.repairMs,50)
})

test('a same-update projectile can destroy the item before queued Set repair',()=>{
 const {e,m}=fixture()
 const item=put(e.equipment.inv,bagSize,'set4_Head','SET')
 item.durability=1;item.repairMs=29990
 e.refreshEquipment()
 m.ai=false
 m.step(16,eye,350,true,[],true)
 assert.equal(item.durability,1)
 m.damage(e,{...swing(10),vx:100,vy:0},'bow',0)
 m.finishRepairs()
 assert.equal(item.durability,0)
 assert.equal(instance(e.equipment.inv,bagSize),undefined)
})