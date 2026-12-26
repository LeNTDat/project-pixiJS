import test from 'node:test'
import assert from 'node:assert/strict'
import {Enemy} from '../src/pixi/enemies.ts'
import {generateEnemyEquipment} from '../src/pixi/enemyEquipment.ts'
import {classes,ranks,kits,enemyStats,equippedEnemyStats} from '../src/pixi/enemyStats.ts'
import {baseKey,catalog,compatibleOff,instance,fits,mainSlot,offSlot} from '../src/pixi/inventory.ts'
import {materials,rarities,validGrade} from '../src/pixi/equipmentData.ts'

const config=(species,profile,level,rank,tier)=>({species,profile,level,rank,tier,kit:kits(species,profile)[0]})
test('enemy equipment matrix respects catalog, slot, resource and rank constraints',()=>{
 for(const species of ['Goblin','Orc']) for(const profile of classes)
 for(const [index,rank] of ranks.entries()) for(let tier=1;tier<=5;tier++)for(let level=1;level<=40;level++){
  const seed=(tier*40+level)*113+index
  const c={...config(species,profile,level,rank,tier),equipmentSeed:seed}
  const {inv,kit}=generateEnemyEquipment(c,'a',seed)
  const main=instance(inv,mainSlot),off=instance(inv,offSlot)
  assert(main)
  if(off)assert(compatibleOff(main.definition,catalog[off.definition]))
  if(profile==='Defender')assert(['shield','big_shield'].includes(baseKey(off?.definition)))
  assert(inv.items.filter(it=>it.rarity==='LEGENDARY').length<=[0,0,1,2,3,5][index])
  for(const item of inv.items){
   const d=catalog[item.definition],m=materials[item.material]
   assert(fits(d,inv.positions.indexOf(item.id)))
   assert(item.requiredLevel<=level&&validGrade(item.material,item.grade))
   if(!item.set)assert(item.requiredLevel>=m.min&&item.requiredLevel<=m.max)
   assert.equal(item.maxDurability,m.durability*rarities[item.rarity].life)
   assert(item.durability>=Math.ceil(item.maxDurability*[20,30,40,50,60,70][index]/100))
   assert(item.durability<=Math.floor(item.maxDurability*[65,75,80,85,90,95][index]/100))
   if(item.set)assert.equal(item.enchantments.length,2)
  }
  if(level===1||level===40){
   const enemy=new Enemy(1,c,20,true)
   assert.equal(enemy.config.kit,kit)
   assert.equal(enemy.weapon,baseKey(main.definition))
   assert.ok(enemy.clip&&enemy.hp>0&&enemy.stamina>0&&enemy.mp>=0)
  }
 }
})

test('spawn seed replays rolls while allocating independent catalog instances',()=>{
 const c={...config('Orc','Defender',40,'Boss',5),equipmentSeed:42}
 const a=new Enemy(1,c,0,true),b=new Enemy(2,c,20,true)
 const rolls=e=>e.equipment.inv.items.map(({id,...rest})=>rest)
 assert.deepEqual(rolls(a),rolls(b))
 assert.notEqual(a.equipment.inv.items[0].id,b.equipment.inv.items[0].id)
 a.equipment.inv.items[0].properties.push({id:'CON',value:100})
 assert.notDeepEqual(rolls(a),rolls(b))
})

test('equipment bonuses are recalculated from natural stats and natural species have no equipment',()=>{
 const c={...config('Goblin','Defender',40,'Boss',5),equipmentSeed:42}
 const e=new Enemy(1,c,0,true),{inv}=e.equipment
 const empty={...inv,items:[],positions:inv.positions.map(()=>null)}
 for(const key of ['maxHealth','maxMana','physicalDefense','maxStamina']){
  assert.equal(equippedEnemyStats(e.naturalStats,empty)[key],e.naturalStats[key])
 }
 assert.ok(e.stats.physicalDefense>e.naturalStats.physicalDefense)
 const chest=instance(inv,17)
 assert.ok(chest&&e.removeArmorOrAccessory(chest.id))
 assert.equal(inv.items.some(item=>item.id===chest.id),false)
 assert.deepEqual(e.stats,equippedEnemyStats(e.naturalStats,inv))
 assert.ok(e.hp<=e.stats.maxHealth)
 const a=enemyStats('Goblin','Defender',40,'Normal')
 const b=enemyStats('Goblin','Defender',40,'Boss')
 assert.ok(Math.abs((equippedEnemyStats(a,inv).physicalDefense-a.physicalDefense)-(equippedEnemyStats(b,inv).physicalDefense-b.physicalDefense))<1e-9)
 for(const [species,profile] of [['Slime','Black'],['Dragon','Fire Dragon']]){
  const natural=new Enemy(2,{...config(species,profile,40,'Boss',5),equipmentSeed:42},0,true)
  assert.equal(natural.equipment,undefined)
  assert.equal(natural.stats,natural.naturalStats)
 }
})
