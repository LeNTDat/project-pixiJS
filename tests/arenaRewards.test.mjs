
import test from 'node:test'
import assert from 'node:assert/strict'
import {requiredExp,advanceExp,enemyExp,validExp} from '../src/pixi/progression.ts'
import {derivePlayer,resourceLevelBonus,naturalStaminaRate} from '../src/pixi/playerResources.ts'
import {derive,attributes} from '../src/pixi/rules.ts'
import {catalog,restore,starter,newCharacter,bonuses,bagSize,slots,instance} from '../src/pixi/inventory.ts'
import {createInstance} from '../src/pixi/equipmentData.ts'
import {lootRanks,lootRarity,rarityWeights,baseChance,materialChance,resolveRewards,swallowedLoot} from '../src/pixi/rewards.ts'
import {groundLifetime,pickup,tickGround} from '../src/pixi/ground.ts'
import {addMaterials,wallet} from '../src/pixi/treasure.ts'
import {SealAura} from '../src/pixi/seals.ts'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'

test('approved EXP curve, legacy migration, cap and surplus',()=>{
 assert.deepEqual([1,5,10,15,20,25,30,35,39,40].map(requiredExp),[100,320,820,2277,5140,10123,18088,30048,43267,0])
 assert.equal(Array.from({length:39},(_,i)=>requiredExp(i+1)).reduce((a,b)=>a+b),420685)
 for(let i=0;i<10;i++)assert.equal(requiredExp(i+1),100+35*i+5*i*i)
 assert.deepEqual(advanceExp(1,90,240),{level:3,exp:90})
 assert.deepEqual(advanceExp(39,43266,100),{level:40,exp:0})
 assert.equal(validExp(2,-12),0)
 assert.equal(restore({...starter(),exp:-5}).exp,0)
 assert.equal(restore(starter()).level,1)
 assert.equal(enemyExp(20,{level:18,species:'Orc',rank:'Elite'}),155)
 assert.equal(enemyExp(20,{level:17,species:'Goblin',rank:'Veteran'}),21)
 assert.equal(enemyExp(20,{level:16,species:'Slime',rank:'Boss'}),0)
 assert.equal(enemyExp(1,{level:15,species:'Slime',rank:'Normal'}),50)
 assert.equal(enemyExp(1,{level:40,species:'Dragon',rank:'Boss'}),0)
})
test('Player capacity and natural regen scale without refilling or compounding',()=>{
 const regular=derive(attributes),b={criticalChance:0,criticalDamage:0,mods:{mpRegen:3}}
 assert.deepEqual(derivePlayer(attributes,1,b),derive(attributes,undefined,b))
 assert.equal(derivePlayer(attributes,40,b).maxMana,regular.maxMana+78)
 assert(Math.abs(derivePlayer(attributes,40,b).manaRegenPerSecond-6.56)<1e-12)
 assert.equal(resourceLevelBonus(40),78)
 assert.equal(naturalStaminaRate(40),1.585)
 const arena=new Encounter(trainingDefaults,()=>{})
 arena.vitals.mana=13;arena.stamina.value=20
 arena.setBonuses(b,40);arena.setBonuses(b,40)
 assert.equal(arena.vitals.mana,13);assert.equal(arena.stamina.value,20);assert.equal(arena.stamina.settings.stMax,178)
})
test('Wooden starter Seal preserves old equipped Seal and has fixed passive only',()=>{
 const slot=bagSize+slots.indexOf('Seal'),inv=newCharacter()
 assert.equal(instance(inv,slot).definition,'wooden_seal')
 const restored=restore(starter())
 assert.equal(instance(restored,slot),undefined)
 const stats=derivePlayer(attributes,1,bonuses(inv))
 assert.equal(stats.manaRegenPerSecond,2.2)
 assert.throws(()=>createInstance('no','wooden_seal',catalog.wooden_seal,{rarity:'RARE'}))
 const guardian=new SealAura(),effect={kind:'Guardian',trigger:'healthBelow',threshold:.4,capacity:12,duration:500,cooldown:2000}
 guardian.equip('test',effect)
 assert.equal(guardian.absorb(25,.8,0),25)
 assert.equal(guardian.absorb(7,.3,0),0)
 assert.equal(guardian.absorb(11,.3,100),6)
 guardian.equip()
 guardian.equip('test',effect)
 assert.equal(guardian.absorb(11,.3,300),11)
 assert.equal(guardian.absorb(11,.3,2000),0)
})
test('approved independent probability boundaries and excluded rarity types',()=>{
 const keys=['COMMON','UNCOMMON','RARE','LEGENDARY','SET']
 const effectiveL=[],effectiveS=[]
 for(const [i,rank] of lootRanks.entries()){
  const weights=rarityWeights[i]
  let start=0
  for(const [j,weight] of weights.entries()){
   if(weight){
    assert.equal(lootRarity(rank,(start+.1)/10000),keys[j])
    assert.equal(lootRarity(rank,(start+weight-.1)/10000),keys[j])
   }
   start+=weight
  }
  assert.equal(start,10000)
  effectiveL.push(baseChance[i]*weights[3]/10000)
  effectiveS.push(baseChance[i]*weights[4]/10000)
 }
 assert.deepEqual(effectiveL,[0,.0015,.25,1.4,3.9,12])
 assert.deepEqual(effectiveS,[0,0,0,.2,1.3,3])
 assert.equal(materialChance({species:'Slime',rank:'Boss'}),.875)
 assert.equal(materialChance({species:'Dragon',rank:'Boss'}),0)
})
test('identity, destroyed equipment, empty Set pool and independently generated rewards',()=>{
 const config={species:'Orc',profile:'Warrior',kit:'sword',rank:'Champion',level:1}
 const item=createInstance('original','melee_1h',catalog.melee_1h),broken={...item,id:'broken',durability:0}
 item.durability=2
 const r=resolveRewards({config,x:0,equipped:[item,broken],reserve:[item]},1,'seed',()=>0,{base:'SET'})
 assert(r.rolls.some(row=>row.result==='No eligible catalog item'))
 assert.equal(r.ground.filter(g=>g.item===item).length,1)
 assert(!r.ground.some(g=>g.item?.id==='broken'))
 assert(r.ground.some(g=>g.kind==='currency'))
 assert(r.ground.some(g=>g.kind==='material'))
 const slime={...config,species:'Slime',profile:'Green',rank:'Normal'}
 const stored=swallowedLoot(slime,'swallow',()=>0)
 assert.equal(stored.items.length,1)
 const droppable=resolveRewards({config:slime,x:0,stored:{items:[item,item],copper:132}},1,'seed',()=>.99)
 assert.equal(droppable.ground.filter(g=>g.item===item).length,1)
 assert(droppable.ground.some(g=>g.copper===132))
})
test('ground lifetime, wallet and partial stash pickup retain ownership',()=>{
 const item=createInstance('legend','melee_1h',catalog.melee_1h,{rarity:'LEGENDARY'},()=>0)
 const reward={item,origin:'enemy_loot',age:0,x:0}
 assert.equal(groundLifetime(reward),Infinity)
 assert.equal(tickGround([reward],301000).length,1)
 assert.equal(tickGround([{...reward,origin:'player_drop'}],10000).length,0)
 const stacks=Array.from({length:16},(_,i)=>({id:i===0?'green_core':'orc_ear',count:i===0?98:99}))
 assert.equal(addMaterials(stacks,'green_core',3).left,2)
 const material={origin:'enemy_loot',kind:'material',id:'floor',age:0,x:0,material:'green_core',quantity:3}
 const currency={origin:'enemy_loot',kind:'currency',id:'cash',age:0,x:0,copper:12345}
 const next=pickup({inventory:{...starter(),treasure:{copper:0,materials:stacks}},ground:[material,currency]},0,0)
 assert.equal(next.ground[0].quantity,2)
 const collected=pickup(next,0,0,50,true)
 assert.deepEqual(wallet(collected.inventory.treasure.copper),{gold:1,silver:23,copper:45})
 assert.equal(pickup(collected,0,0),undefined)
 assert.equal(tickGround(collected.ground,300000).length,0)
})
test('no reward on admin clear or on death prevention; final attribution is emitted once',()=>{
 const m=new EnemyManager(),config={species:'Goblin',profile:'Warrior',rank:'Normal',level:1,kit:'sword',equipmentSeed:1}
 const calls=[];m.onDeath=event=>{calls.push(event)}
 m.spawn(config,20,true);m.clear()
 const e=m.spawn(config,20,true)
 const off=e.equipment.inv.items[0]
 off.rarity='LEGENDARY';off.trait={id:'LT53',state:'ACTIVE',progress:0}
 e.refreshEquipment()
 const hit=id=>m.damage(e,{id,raw:1e8,type:'physical',owner:'player',hit:new Set()},'melee_1h',0)
 hit(1);assert.equal(calls.length,0);assert.equal(e.hp,1)
 e.power.time+=3000
 hit(2);hit(3)
 assert.equal(calls.length,1);assert.equal(calls[0].playerAttributed,true)
})


