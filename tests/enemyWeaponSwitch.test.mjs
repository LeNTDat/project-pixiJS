import test from 'node:test'
import assert from 'node:assert/strict'
import {Enemy,EnemyManager,switchTiming} from '../src/pixi/enemies.ts'
import {generateEnemyEquipment,generateEnemyReserve,reserveOdds} from '../src/pixi/enemyEquipment.ts'
import {baseKey,catalog,compatibleOff,instance,mainSlot,offSlot} from '../src/pixi/inventory.ts'
import {equippedEnemyStats} from '../src/pixi/enemyStats.ts'

const spawn=(profile,tier=4,extras={})=>({species:'Goblin',profile,level:25,rank:'Elite',kit:'sword',tier,equipmentSeed:1,forceReserve:true,...extras})
const body={x:0,y:0,height:89,guard:'none',rollMs:-1,facing:1}
test('reserve uses separate instances, compatible hands, tier odds, and one shared Legendary budget',()=>{
 for(const [index,odds] of reserveOdds.entries()){
  let generated=0
  const count=1000
  for(let seed=0;seed<count;seed++){
   const c=spawn('Archer',index+1,{equipmentSeed:seed})
   const a=generateEnemyEquipment(c,'primary',seed)
   const b=generateEnemyReserve(c,'reserve',a)
   if(!b)continue
   generated++
   const main=instance(b.inv,mainSlot), off=instance(b.inv,offSlot)
   assert.equal(baseKey(main.definition),'dagger')
   assert.ok(!off||compatibleOff(main.definition,catalog[off.definition]))
   const items=[...a.inv.items,...b.inv.items]
   assert.equal(new Set(items.map(item=>item.id)).size,items.length)
   assert.ok(items.filter(item=>item.rarity==='LEGENDARY').length<=1)
   assert.ok(b.inv.items.length<=2)
  }
  if(!odds)assert.equal(generated,0)
  else assert.ok(Math.abs(generated/count-odds)<.06)
 }
})
test('commit changes only active hands, clamps resources and preserves cooldown and item identity',()=>{
 const e=new Enemy(1,spawn('Archer'),0,true)
 const weight=e.carriedWeight,original=instance(e.primary.inv,mainSlot),next=instance(e.reserve.inv,mainSlot)
 e.now=1000;e.hp=70;e.mp=12;e.stamina=25;e.reloadUntil=6500;e.cooldown=400
 assert.equal(e.weapon,'bow')
 assert.ok(e.requestSwitch('Test'))
 e.now+=switchTiming.commit-1;e.advanceSwitch()
 assert.equal(e.weapon,'bow')
 e.now++;e.advanceSwitch()
 assert.equal(e.weapon,'dagger')
 assert.equal(instance(e.equipment.inv,mainSlot),next)
 assert.equal(e.activeLoadout,1)
 assert.deepEqual(e.stats,equippedEnemyStats(e.naturalStats,e.equipment.inv))
 assert.equal(e.carriedWeight,weight)
 assert.deepEqual([e.hp,e.mp,e.stamina,e.reloadUntil,e.cooldown],[70,12,25,6500,400])
 e.now+=switchTiming.duration;e.advanceSwitch()
 assert.equal(e.requestSwitch('Too early'),false)
 e.now=e.switchUntil
 assert.ok(e.requestSwitch('Return'))
 e.now+=switchTiming.duration;e.advanceSwitch()
 assert.equal(instance(e.equipment.inv,mainSlot),original)
 assert.equal(e.weapon,'bow')
 assert.equal(e.switching,false)
})
test('committed actions block switching and control or death interrupts it',()=>{
 const m=new EnemyManager()
 const e=m.spawn(spawn('Archer'),20,true)
 e.play(e.attackProfile,'Attack')
 assert.equal(e.requestSwitch('Blocked'),false)
 e.play('idle','Idle')
 assert.ok(e.requestSwitch('Stagger'))
 e.lock=300
 m.step(16,body,500)
 assert.equal(e.switching,false)
 assert.equal(e.weapon,'bow')
 e.lock=0;e.now=e.switchUntil
 assert.ok(e.requestSwitch('Death'))
 m.damage(e,{id:1,raw:1e6,type:'physical',owner:'player',hit:new Set()},'melee_1h',3)
 assert.equal(e.alive,false)
 assert.equal(e.switching,false)
 assert.equal(e.weapon,'bow')
})
test('tactical switch uses observed range and hysteresis and re-evaluates compatible skills',()=>{
 const a=new Enemy(1,spawn('Archer',3),0,true)
 a.target=true;a.brain.lastX=50
 a.now=1000;assert.equal(a.tacticalSwitch(),false)
 a.now+=switchTiming.stable;assert.equal(a.tacticalSwitch(),true)
 a.now+=switchTiming.duration;a.advanceSwitch()
 assert.ok(a.reserve&&a.activeLoadout===1)
 a.brain.lastX=75;a.now=a.switchUntil;assert.equal(a.tacticalSwitch(),false)
 a.brain.lastX=145;a.now+=switchTiming.stable;assert.equal(a.tacticalSwitch(),false)
 a.now+=switchTiming.stable;assert.equal(a.tacticalSwitch(),true)
 const mage=new Enemy(2,spawn('Mage'),0,true)
 const prev=mage.weapon
 assert.ok(mage.requestSwitch('Magic'))
 mage.now+=switchTiming.duration;mage.advanceSwitch()
 assert.notEqual(mage.weapon,prev)
 assert.ok(mage.magicCost>0)
})

test('unarmed reserve uses the existing fist attack without creating an item',()=>{
 const e=new Enemy(1,spawn('Brawler'),20,true)
 assert.equal(e.reserve.inv.items.length,0)
 assert.ok(e.requestSwitch('Unarmed'))
 e.now+=switchTiming.duration;e.advanceSwitch()
 assert.equal(e.weapon,'fist')
 assert.equal(e.attackProfile,'attack_unarmed')
 assert.equal(instance(e.equipment.inv,mainSlot),undefined)
 assert.ok(e.atlas.states.attack_unarmed)
})