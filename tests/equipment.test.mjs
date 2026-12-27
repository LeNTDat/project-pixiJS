import test from 'node:test'
import assert from 'node:assert/strict'
import {characterLevel,starter,restore,addItem,instance,catalog,mainSlot,offSlot,bagSize,transfer,bonuses,equipment,consume,applyWear} from '../src/pixi/inventory.ts'
import {grades,materials,createInstance,validGrade,eligible,properties,broken} from '../src/pixi/equipmentData.ts'
import {drop,pickup} from '../src/pixi/ground.ts'
import {attributes,derive} from '../src/pixi/rules.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
const create=(k,o={},n=.5)=>createInstance('id',k,catalog[k],o,()=>n)
const at=(v,k)=>v.positions.findIndex((_,i)=>instance(v,i)?.definition===k)
const equip=(v,k,slot=mainSlot)=>transfer(v,at(v,k),slot)
test('level bounds and neutral migration',()=>{
 assert.deepEqual([-3,1,20.5,40,55,null,NaN].map(characterLevel),[1,1,20,40,40,1,1])
 const v=starter()
 delete v.level
 v.items=v.items.map(({id,definition})=>({id,definition}))
 assert.deepEqual(restore(v),starter())
})
test('material matrix, grade validation and material level bands',()=>{
 for(const [material,m] of Object.entries(materials)){
  for(const grade of Object.keys(grades)){
   const make=()=>create('bow',{material,grade})
   if(!validGrade(material,grade))assert.throws(make)
   else assert.equal(make().maxDurability,m.durability)
  }
  for(const requiredLevel of [m.min-1,m.max+1])assert.throws(()=>create('bow',{material,requiredLevel}))
 }
 assert.throws(()=>create('bow',{material:'Steel',grade:'S'}))
})
test('level rejects equip and reverse swap atomically',()=>{
 const v=addItem(starter(),'axe',{material:'Adamantite'})
 const n=at(v,'axe'),before=structuredClone(v)
 for(const [a,b] of [[n,mainSlot],[mainSlot,n]])assert.match(transfer(v,a,b),/40/)
 assert.deepEqual(v,before)
 assert.equal(equipment(equip({...v,level:40},'axe')).main,'axe')
})
test('rarity counts, standout, uniqueness and type filters',()=>{
 for(const k of Object.keys(catalog).filter(k=>!catalog[k].setId&&!catalog[k].fixedRarity))for(const [rarity,lo,hi] of [['COMMON',0,0],['UNCOMMON',1,2],['RARE',3,4],['LEGENDARY',5,5]]){
  for(const n of [0,.999]){
   const p=create(k,{rarity},n).properties
   assert.equal(p.length,n?hi:lo)
   assert.equal(new Set(p.map(x=>x.id)).size,p.length)
   assert.equal(p.filter(x=>x.standout).length,+(rarity==='LEGENDARY'))
   for(const x of p){
    assert(eligible(catalog[k],rarity,x.id))
    assert.equal(x.value>properties[x.id].max,x.standout)
   }
  }
 }
 for(const rarity of ['RUNES','SET'])assert.throws(()=>create('bow',{rarity}))
 for(const k of ['STR','DEX','AGI','INT','CON','armor','health','mana','iceRes','velocity'])assert(!eligible(catalog.axe,'RARE',k))
 for(const slot of ['Head','Ring','Off-hand'])assert(!eligible({slot},'RARE','buildup'))
 assert(eligible(catalog.bow,'RARE','buildup'))
})
test('independent instances survive wear, drop, pickup, save and reload without reroll',()=>{
 const v=addItem(addItem(starter(),'axe',{rarity:'LEGENDARY'}),'axe',{rarity:'RARE',grade:'E'})
 const a=v.items.at(-2),b=v.items.at(-1)
 assert.notEqual(a.id,b.id)
 delete a.trait
 a.special={effects:['Test']}
 const worn=applyWear(equip(v,'axe'),'weapon')
 assert.equal(instance(worn,mainSlot).durability,499.5)
 assert.equal(a.durability,500)
 assert.equal(b.durability,100)
 const ground=drop({inventory:worn,ground:[]},mainSlot,a.id,0)
 const loaded=restore(JSON.parse(JSON.stringify(pickup(ground,0,0).inventory)))
 assert.deepEqual(loaded.items.find(x=>x.id===a.id),instance(worn,mainSlot))
 assert.deepEqual(loaded.items.find(x=>x.id===b.id),b)
})
test('caps, recalculation, broken gear and unbreakable wear',()=>{
 const v=starter(),a=instance(v,mainSlot)
 a.rarity='RARE'
 a.properties=[{id:'criticalChance',value:99},{id:'criticalDamage',value:199},{id:'speed',value:2}]
 const s=derive(attributes,undefined,bonuses(v))
 assert.equal(s.criticalChance,65);assert.equal(s.criticalDamage,300)
 assert.deepEqual(bonuses(transfer(transfer(v,mainSlot,0),0,mainSlot)),bonuses(v))
 const worn=consume(v,mainSlot,200)
 assert(broken(instance(worn,mainSlot)));assert(!equipment(worn).enabled)
 assert.equal(bonuses(worn).mods.speed,undefined)
 assert.equal(worn.items.length,v.items.length)
 a.unbreakable=true
 assert.equal(applyWear(v,'weapon'),v)
})
for(const [main,ok,bad] of [['bow','arrow_quiver','bolt_quiver'],['crossbow','bolt_quiver','arrow_quiver']]){
 test(main+' optional quiver, incompatible swaps and full bag',()=>{
  const v=equip(addItem(addItem(starter(),ok),bad),main)
  assert.equal(equipment(v).main,main)
  for(const k of [bad,'shield'])assert.equal(typeof equip(v,k,offSlot),'string')
  let w=equip(v,ok,offSlot)
  assert.deepEqual(restore(w),w)
  assert.equal(instance(equip(w,'melee_1h'),offSlot),undefined)
  while(w.positions.slice(0,bagSize).includes(null))w=addItem(w,'axe')
  const copy=structuredClone(w)
  assert.equal(equip(w,'axe'),'Inventory full')
  assert.equal(drop({inventory:w,ground:[]},mainSlot,w.positions[mainSlot],0),undefined)
  assert.deepEqual(w,copy)
 })
}
test('one armor piece per damaging hit, attributes and resistance',()=>{
 catalog.hat={name:'Hat',slot:'Head',armor:5,weight:1}
 catalog.coat={name:'Coat',slot:'Chest',armor:3,weight:1}
 const v=equip(equip(addItem(addItem(starter(),'hat',{rarity:'RARE'}),'coat'),'hat',bagSize),'coat',bagSize+1)
 instance(v,bagSize).properties=[{id:'STR',value:1},{id:'health',value:5},{id:'iceRes',value:4}]
 const b=bonuses(v),s=derive(attributes,undefined,b)
 assert.equal(s.maxHealth,105);assert.equal(s.physicalDefense,28);assert.equal(b.resistances.ice,4)
 const w=applyWear(v,'armor')
 assert.deepEqual([0,1].map(n=>instance(w,bagSize+n).durability),[99,100])
})
test('combat spends once per connected combo, release or cast, including buildup snapshot',()=>{
 const a=new Encounter(trainingDefaults,()=>{},()=>.5),events=[]
 a.onWear=e=>events.push(e)
 a.dummyX=110
 a.setBonuses({...bonuses(starter()),mods:{fire:2,buildup:4}})
 const blade={hand:{x:90,y:-30},tip:{x:125,y:-30},radius:3}
 a.begin();a.openWindow('slash');a.closeWindow()
 for(const id of [1,1,2]){
  a.begin(id);a.openWindow('slash');a.swing(blade);a.swing(blade)
 }
 assert.equal(a.effects.dummy.meters.find(m=>m.key==='burn').value,78)
 assert.equal(events.length,2)
 for(const k of ['bow','wand']){
  a.begin();a.release(k,blade.hand,1);a.release(k,blade.hand,1)
 }
 a.vitals.mana=0;a.begin();a.release('wand',blade.hand,1)
 assert.deepEqual(events,Array(4).fill('weapon'))
})
test('dodge avoids wear, regular guard spends once despite duplicate contact',()=>{
 const a=new Encounter(trainingDefaults,()=>{},()=>.5),events=[]
 a.onWear=e=>events.push(e)
 const p={x:0,y:0,height:60,facing:1,rollMs:100,guard:'shield'}
 const blade={hand:{x:0,y:-25},tip:{x:20,y:-25},radius:3}
 for(const id of [1,2]){
  const attack={id,owner:'dummy',type:'physical',hit:new Set(),raw:30}
  for(let n=0;n<2;n++)a.receiveMelee(attack,blade,blade,40,p)
  p.rollMs=-1
 }
 assert.deepEqual(events,['shield','armor'])
})
