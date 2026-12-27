import test from 'node:test'
import assert from 'node:assert/strict'
import {sets,traits} from '../src/pixi/content.ts'
import {drawTrait,pool,requirement,active} from '../src/pixi/legend.ts'
import {sample,builds,fixture} from '../src/pixi/lab.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {propagate} from '../src/pixi/groupHits.ts'
import {starter,addItem,instance,transfer,bonuses,restore,repair,awaken,consume,bagSize,mainSlot,offSlot,equipment,catalog,weights} from '../src/pixi/inventory.ts'
import {validGrade,createInstance} from '../src/pixi/equipmentData.ts'
import {drop,pickup} from '../src/pixi/ground.ts'
import {attributes,derive} from '../src/pixi/rules.ts'
const player={x:0,y:0,height:88,facing:1,rollMs:-1,guard:'none'}
function arena(m={}){
 const a=new Encounter({...trainingDefaults,hp:10000},()=>{},()=>.2)
 a.setBonuses({criticalChance:0,criticalDamage:0,mods:m});a.reset();a.dummyX=70
 return a
}
const attack=()=>({id:1,type:'physical',owner:'player',raw:20,hit:new Set()})
const roll=(...seq)=>()=>seq.shift()
const reload=v=>restore(JSON.parse(JSON.stringify(v)))
test('catalog, probability boundaries and compatible selection',()=>{
 assert.deepEqual(['CT','UT','LT'].map(k=>Object.keys(traits).filter(v=>v.startsWith(k)).length),[8,7,64])
 assert.equal(drawTrait('bow',roll(.3)),undefined)
 assert.equal(drawTrait('bow',roll(.29,.649,0)).id,'CT01')
 assert.equal(drawTrait('bow',roll(.29,.65,0)).id,'UT01')
 assert.deepEqual(drawTrait('bow',roll(.29,.96,.9,.2)),{id:'LT28',state:'SEALED',progress:0})
 assert.equal(drawTrait('bow',roll(.29,.96,.1,.31)).state,'ACTIVE')
 for(const k of Object.keys(catalog).filter(k=>!catalog[k].setId&&!catalog[k].fixedRarity)){
  const list=pool(k)
  for(const id of list.slice(15))assert.equal(traits[id].key,k)
  assert(!list.includes('LT11'))
  for(const id of ['LT15','LT16'])assert.equal(list.includes(id),k==='dual_dagger')
  for(const rarity of ['COMMON','UNCOMMON','RARE'])assert(!createInstance('x',k,catalog[k],{rarity}).trait)
 }
})
test('sealed instance, failed event, drop, pickup, save and awakening',()=>{
 let v=transfer(fixture(starter(),'melee_1h',{rarity:'LEGENDARY'},{id:'LT01',state:'SEALED',progress:998}),7,mainSlot)
 const id=v.positions[mainSlot]
 assert.equal(instance(v,mainSlot).properties.length,5)
 assert(!bonuses(v).mods.LT01)
 assert.equal(awaken(v,'orc'),v)
 v=awaken(v,'slime')
 v=reload(pickup(drop({inventory:v,ground:[]},mainSlot,id,0),0,0).inventory)
 const pos=v.positions.indexOf(id)
 assert.equal(instance(v,pos).trait.progress,999)
 v=transfer(v,pos,mainSlot)
 v=reload(awaken(v,'slime'))
 assert.equal(instance(v,mainSlot).trait.state,'AWAKENED')
 assert.equal(bonuses(v).mods['LT01+'],1)
 assert(!bonuses(consume(v,mainSlot,2000)).mods.LT01)
 for(const [k,t] of Object.entries(traits))if(t.key)assert(requirement(k)[1]>0)
})
test('shared limits, legendary uniqueness, instance-local weight and wear',()=>{
 const v=sample([1])
 for(const it of v.items){it.rarity='LEGENDARY';it.trait={id:'CT01',state:'ACTIVE',progress:0}}
 assert.equal(bonuses(v).mods.CT01,3)
 for(const it of v.items)it.trait.id='UT07'
 assert.equal(bonuses(v).mods.UT07,2)
 for(const it of v.items)it.trait.id='LT61'
 assert.equal(bonuses(v).mods.LT61,1)
 const a=starter(),item=instance(a,mainSlot)
 item.rarity='LEGENDARY';item.wear=.5;item.trait={id:'CT05',state:'ACTIVE',progress:0}
 const w=weights(a,derive(attributes)).total
 item.trait.id='CT06'
 assert.equal(weights(a,derive(attributes)).total-w,.75)
 assert.equal(instance(consume(a,mainSlot),mainSlot).durability,99.6)
 assert.equal(active(item),'CT06')
})
for(const s of sets)test('fixed set '+s.name,()=>{
 const v=sample([s.id]),b=bonuses(v),kit=equipment(v)
 assert.equal(b.pieces[s.id].length,s.pieces.length)
 assert.equal(kit.enabled,true)
 assert.deepEqual(reload(v).positions,v.positions)
 assert.equal(bonuses(reload(v)).pieces[s.id].length,s.pieces.length)
 for(const item of v.items){
  assert(validGrade(item.material,item.grade))
  assert.equal(item.rarity,'SET');assert(!item.trait)
  assert([2,3].includes(item.properties.length));assert.equal(item.wear,1)
  assert.deepEqual(item.properties,createInstance('copy',item.definition,catalog[item.definition]).properties)
  assert.equal(item.creator,'Sup — Sorcerer of the Umbral Prism')
 }
 const a=arena(b.mods)
 assert(a.powers.full(s.id))
 assert.equal(a.powers.power,s.id<=5?s.id:0)
})
test('69 unique IDs, full bag, mixed builds, single piece counted once',()=>{
 assert.equal(new Set(sets.flatMap(s=>s.pieces.map(p=>p.id))).size,69)
 for(const [key,parts] of Object.entries(builds)){
  let v=sample(parts)
  const sizes=Object.values(bonuses(v).pieces).map(p=>p.length).sort()
  assert.deepEqual(sizes,key==='Poison'?[2,3,4]:[2,3,5])
  for(let i=0;i<bagSize;i++)v=addItem(v,'hammer')
  assert.equal(addItem(v,'shield'),'Inventory full')
  assert.equal(new Set(v.positions).size,27)
  assert.deepEqual(reload(v).positions,v.positions)
 }
 const v=sample([6],1)
 const twice=transfer(addItem(v,'set6_RingA'),0,bagSize+6)
 assert.equal(bonuses(twice).pieces[6].length,1)
})
test('discovery survives loss, broken pieces excluded, repair interval and cap',()=>{
 const v=sample([3])
 const broken=consume(v,bagSize,9999)
 assert.equal(bonuses(broken).mods.S3,4)
 assert.deepEqual(reload(broken).discovered,[3])
 assert.equal(bonuses(repair(broken,29999)).mods.S3,4)
 assert.equal(bonuses(repair(broken,30000)).mods.S3,5)
 const full=instance(repair(broken,999999999),bagSize)
 assert.equal(full.durability,full.maxDurability)
 const partial=sample([3],4)
 assert(!partial.discovered?.length)
 assert.deepEqual(transfer(addItem(partial,'set3_Hands'),0,20).discovered,[3])
})
test('resource gates, six Genesis pulses plus six parts, no swap cooldown bypass',()=>{
 const a=arena({S2:11}),p=a.powers,events=[]
 p.emit=e=>events.push(e)
 a.vitals.mana=2;assert(!p.activate({x:70,y:-40}))
 a.vitals.mana=a.stats.maxMana;assert(p.activate({x:70,y:-40}))
 assert.equal(a.vitals.mana,a.stats.maxMana/2)
 p.tick(1499,player);assert.equal(events.length,0)
 p.tick(8001,player);assert.equal(events.length,12)
 assert.deepEqual(events.slice(0,6).map(e=>e.type),['earth','fire','water','ice','wind','electric'])
 p.sync({});p.sync({S2:11});assert(!p.activate({x:0,y:0}))
})
test('Undying King takes precedence over Second Life and limits extensions',()=>{
 const p=arena({S1:11,LT53:1}).powers
 p.v.health=0;p.survive()
 assert.equal(p.v.health,p.s.maxHealth/2);assert(!p.cooldown.life)
 assert.equal(p.damage(100),0)
 for(let n=0;n<12;n++)p.kill()
 assert.equal(p.until.R1,25000)
 p.tick(3001,player);p.v.health=0;p.survive()
 assert.equal(p.v.health,1)
})
test('Fortress storage and Sanctuary shield use separate resources',()=>{
 const p=arena({S3:5}).powers
 assert(p.activate(player));assert.equal(p.defend(p.s).physicalDefense,p.s.physicalDefense*2)
 assert.equal(p.damage(100),70);assert.equal(p.stored,6);assert.equal(p.status('overbalance'),0)
 p.tick(12000,player);assert.equal(p.stored,0)
 const q=arena({S5:5}).powers
 q.v.health=10;q.survive();assert.equal(q.shield,q.s.maxMana/2)
 assert.equal(q.damage(10,{fire:10}),0);assert.equal(q.absorbed,10)
 assert.equal(q.status('burn'),0);q.tick(3001,player);assert.equal(q.status('burn'),1)
 q.damage(500,{ice:500});assert.equal(q.shield,0);assert.equal(q.pending.length,1)
})
test('delayed shadows are secondary and cannot duplicate hit or heal',()=>{
 const a=arena({S4:5,UT05:1}),p=a.powers
 assert(p.activate(player));assert.equal(p.st.value,70)
 const hit=attack();a.contact(hit,'dummy');a.contact(hit,'dummy')
 assert.equal(p.pending.length,2)
 p.tick(149,player);assert.equal(p.pending.length,2)
 p.tick(1,player);assert.equal(p.pending.length,1)
 p.tick(150,player);assert.equal(p.pending.length,0)
 assert.equal(p.counts.rhythm,1)
})
test('shared cooldown, dodge, counter, resonance and crit charge',()=>{
 const p=arena({UT04:2,LT14:1,S4:5,S7:3}).powers
 p.st.value=0;p.dodge();p.sync({});p.sync({UT04:2,LT14:1,S4:5,S7:3});p.dodge()
 assert.equal(p.st.value,30)
 const a=attack();p.attack(a);assert.equal(a.raw,52);assert.equal(a.penetration,.3)
 for(let i=0;i<5;i++)p.hit(a,20,true,{physical:20})
 const next=attack();p.attack(next);assert.equal(Object.values(next.channels)[0],20)
})
test('ranged and spell procs consume only one release',()=>{
 const a=arena({LT27:1});let wears=0;a.onWear=()=>wears++
 a.begin();a.release('bow',player,1);assert.equal(a.shots.length,3);assert.equal(wears,1)
 assert.equal(a.shots.filter(s=>s.secondary).length,2)
 const b=arena({LT33:1,LT42:1,S2:11})
 for(let n=0;n<6;n++){b.begin();b.release('wand',player,1)}
 assert.equal(b.shots.length,8);assert.equal(b.powers.pending.length,6)
 assert.equal(b.vitals.mana,b.stats.maxMana-5*5*.75)
})
test('group simulation excludes duplicate targets and secondary chains',()=>{
 const targets=()=>Array.from({length:6},(_,i)=>({id:String(i),x:10+i*12,y:0,hp:100,armor:0}))
 const a={source:'0',x:0,y:0,facing:1,raw:20,type:'physical'}
 for(const [id,count] of [['LT23',5],['LT29',2],['LT31',3],['LT36',2],['LT25',11]]){
  const t=targets(),m={[id]:1}
  assert.equal(propagate(m,a,t).length,count)
  assert.equal(propagate(m,{...a,secondary:'echo'},t).length,0)
 }
 const t=targets();t[0].hp=0;t[0].poison=100
 assert.equal(propagate({S12:3},a,t).length,5)
 assert(t.slice(1).every(i=>i.poison===20))
})
test('set interactions across cast, guard, roll, freeze, combo and kill',()=>{
 const p=arena({S8:2,S9:2,S10:2,S13:4,S14:5,S15:6}).powers
 for(let n=0;n<4;n++)p.cast(attack())
 p.block(true,30,true)
 const hit=attack();p.attack(hit);hit.final=true
 for(let n=0;n<5;n++)p.hit(hit,12,false,{ice:12})
 p.roll();p.tick(1,player)
 const sources=p.marks.map(m=>m.source)
 for(const k of ['Forbidden Spell','Solar Retribution','Lunar Hunt','Absolute Zero','Lightning Trail','Dragon Breath'])assert(sources.includes(k),k)
 const q=arena({S6:3,UT02:1,UT03:1}).powers
 q.v.health=10;q.v.mana=0;q.survive();q.tick(5000,player);q.kill()
 assert.equal(q.v.health,10+.18*q.s.maxHealth);assert.equal(q.v.mana,q.s.maxMana*.05)
})
test('quiver and paired weapons resolve to existing combat profiles',()=>{
 for(const [id,k,off] of [[1,'melee_1h','shield'],[2,'staff_1h','orb'],[9,'bow','none'],[10,'wand','spellbook']]){
  const inv=sample([id]);assert.equal(equipment(inv).main,k);assert.equal(equipment(inv).off,off)
  assert(instance(inv,offSlot))
 }
})
test('all available exclusive traits persist and awaken from their own objective',()=>{
 let count=0
 for(const [id,{key}] of Object.entries(traits)){
  if(!key||!catalog[key])continue
  const [event,goal]=requirement(id)
  const base=key==='arrow_quiver'?'bow':key==='bolt_quiver'?'crossbow':'melee_1h'
  const v=fixture(starter({main:base}),key,{rarity:'LEGENDARY'},{id,state:'SEALED',progress:goal-1})
  const slot=catalog[key].slot
  const pos=slot==='Ring'?21:slot==='Main hand'?mainSlot:slot==='Off-hand'?offSlot:bagSize+['Head','Chest','Legs','Feet','Hands','Ring 1','Ring 2','Necklace'].indexOf(slot)
  const worn=transfer(v,7,pos)
  assert.equal(typeof worn,'object',id)
  assert(!bonuses(worn).mods[id])
  const awakened=reload(awaken(worn,event))
  assert.equal(instance(awakened,pos).trait.state,'AWAKENED',id)
  assert.equal(bonuses(awakened).mods[id+'+'],1,id)
  count++
 }
 assert.equal(count,62)
})
