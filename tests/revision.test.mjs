import test from 'node:test'
import assert from 'node:assert/strict'
import {createInstance,enchantPool,totals} from '../src/pixi/equipmentData.ts'
import {catalog,restore,transfer,bagSize,bonuses,instance,repair,consume,mainSlot,starter,lockedOff} from '../src/pixi/inventory.ts'
import {ResourceQuote} from '../src/pixi/resourceQuote.ts'
import {sample} from '../src/pixi/lab.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {drop,pickup} from '../src/pixi/ground.ts'
import {createCombat,clips} from '../src/pixi/combat.ts'
import {cost} from '../src/pixi/stamina.ts'
import {derive,attributes} from '../src/pixi/rules.ts'
const arena=()=>new Encounter(trainingDefaults,()=>{},()=>.5)
test('all Sup items draw independently with replacement and keep fixed lines',()=>{
 for(const [key,d] of Object.entries(catalog).filter(([,d])=>d.setId)){
  const initial=structuredClone(d)
  let draws=0
  const it=createInstance('id',key,d,{},()=>{draws++;return 0})
  assert.equal(draws,4)
  assert.equal(it.enchantments.length,2)
  assert.deepEqual(...it.enchantments)
  assert.deepEqual(it.properties,d.fixed)
  assert.deepEqual(initial,d)
  assert(!it.trait)
  if(d.category==='weapon')assert(!enchantPool(d).some(k=>['STR','AGI','DEX','CON','INT'].includes(k)))
 }
})
test('migration rolls once, duplicates stack with fixed rolls and survive drop and repair',()=>{
 const v=sample([1]),item=instance(v,mainSlot)
 for(const it of v.items){delete it.enchantVersion;delete it.enchantments}
 item.durability=3
 const fixed=restore(v)
 const loaded=instance(fixed,mainSlot)
 assert.equal(loaded.durability,3)
 assert.deepEqual(v.positions,fixed.positions)
 assert.deepEqual(fixed.discovered,v.discovered)
 assert.deepEqual(restore(fixed),fixed)
 loaded.enchantments=[{id:'physical',value:2},{id:'physical',value:3}]
 assert.equal(totals(loaded).physical,8)
 const world=drop({inventory:fixed,ground:[]},mainSlot,item.id,0)
 const back=pickup(world,0,0)
 assert.deepEqual(instance(restore(back.inventory),0),loaded)
 const broken=consume(fixed,mainSlot,10)
 assert.equal(bonuses(broken).pieces[1].length,10)
 assert.deepEqual(instance(repair(broken,30000),mainSlot).enchantments,loaded.enchantments)
 assert.equal(bonuses(repair(broken,30000)).pieces[1].length,11)
})
test('discoveries persist across complete removal while active effects stop',()=>{
 let v=sample([3])
 const a=arena()
 a.setBonuses(bonuses(v))
 assert(a.powers.activate({x:0,y:0}))
 const cd=a.powers.cooldown.R3
 for(let i=0;i<5;i++){
  v=transfer(v,i+bagSize,i)
  a.setBonuses(bonuses(v))
  assert(!a.powers.fortress)
  assert.equal(a.powers.cooldown.R3,cd)
 }
 const saved=restore(v)
 assert(saved.discovered.includes(3))
 assert.deepEqual(bonuses(saved).pieces,{})
 assert.equal(derive(attributes,undefined,bonuses(saved)).physicalDefense,20)
})
test('quotes fade, throttle independently and clear',()=>{
 const q=new ResourceQuote()
 q.reject('Mana',0);q.reject('Mana',999)
 assert.equal(q.start,0)
 q.reject('Stamina',999)
 assert.equal(q.sample(1000).text,'Not enough stamina')
 q.reject('Mana',1000)
 assert.equal(q.sample(1000).text,'Not enough mana')
 assert(q.sample(2400).alpha<1)
 assert(!q.sample(2500))
 q.reject('Stamina',3000);q.clear();assert(!q.sample(3001))
})
test('final resource check honors blood pact and cooldown before rejection',()=>{
 const a=arena(),messages=[]
 a.onReject=k=>messages.push(k)
 a.vitals.mana=0
 assert(!a.canCast('staff'))
 a.powers.sync({LT61:1})
 assert(a.canCast('staff'))
 a.setBonuses(bonuses(sample([4])))
 a.stamina.value=0
 assert(!a.powers.activate({x:0,y:0}))
 a.powers.cooldown.R4=10000
 assert(!a.powers.activate({x:0,y:0}))
 assert.deepEqual(messages,['Mana','Stamina','Skill'])
})
test('greatsword windows, action wear, offhand lock and final strike',()=>{
 const a=arena(),events=[],wear=[]
 a.onWear=k=>wear.push(k)
 const body={x:0,y:0,height:88,guard:'none',facing:1,rollMs:-1}
 a.configure({...trainingDefaults,position:49,hp:500})
 a.step(0,body,300,-200)
 let time=0
 const combat=createCombat(e=>{
  events.push([time,e.type,e.final])
  if(e.type==='combo_step')a.begin(e.comboId)
  if(e.type==='hit_start')a.openWindow(e.step.motion,e.step.damage,e.step.push,e.weapon)
  if(e.type==='hit_end')a.closeWindow()
 },(k,i)=>{
  const p=clips[k].frames[i],pt=([x,y])=>({x:x-50,y:y-95})
  a.swing({hand:pt(p.main),tip:pt(p.impact),radius:4})
 })
 assert(lockedOff(starter({main:'melee_2h'})))
 assert.equal(cost('melee_2h'),20)
 for(let step=0;step<3;step++){combat.press({main:'melee_2h'});combat.advance(2000)}
 assert.deepEqual(events.filter(e=>e[1]==='hit_start').map(e=>e[2]),[false,false,true])
 assert.equal(events.filter(e=>e[1]==='ground_impact').length,2)
 assert.equal(events.filter(e=>e[1]==='hit_end').length,3)
 assert.deepEqual(wear,['weapon'])
})
