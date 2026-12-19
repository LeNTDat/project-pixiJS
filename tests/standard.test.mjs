import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createInstance,materials} from '../src/pixi/equipmentData.ts'
import {catalog,transfer,starter,mainSlot,offSlot,addItem,instance,equipment,lockedOff} from '../src/pixi/inventory.ts'
import {profiles,duration} from '../src/pixi/arsenal.ts'
import {attachment,swordEdge} from '../src/pixi/attachment.ts'
import {clips,createCombat} from '../src/pixi/combat.ts'
import {combos} from '../src/pixi/balance.ts'
import {sweptBlade} from '../src/pixi/rules.ts'
import {targetBox,Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import rig from '../src/assets/standard/rig.json' with {type:'json'}
test('all ordinary equipment instantiates at each allowed grade and uses the matching artwork',()=>{
 const keys=Object.keys(catalog).filter(k=>!catalog[k].setId)
 assert.equal(keys.length,32)
 for(const key of keys)for(const [name,m] of Object.entries(materials)){
  for(const grade of m.grades){
   const it=createInstance('id',key,catalog[key],{material:name,grade})
   assert.equal(it.material,name);assert.equal(it.grade,grade)
   assert(it.durability>0)
  }
  const shared=catalog[key].category==='accessory'||key==='melee_2h'&&name==='Iron'
  const icon=(shared?'':name.toLowerCase()+'-')+key
  assert(existsSync('src/assets/inventory/item-'+icon+'.png'),icon)
 }
 assert.equal(Object.keys(rig.rows).length,23)
 for(const [key,{w,h,pivot,tip}] of Object.entries(rig.rows)){
  const file=readFileSync('src/assets/standard/'+key+'.png')
  assert.equal(file.readUInt32BE(16),w*6);assert.equal(file.readUInt32BE(20),h)
  for(const [x,y] of [pivot,tip])assert(x>=0&&x<w&&y>=0&&y<h,key)
 }
})
test('paired weapon full bag transfer is atomic and only locks one off-hand',()=>{
 let v=starter({off:'shield'})
 const slot=v.positions.indexOf(null)
 v=addItem(v,'dual_dagger')
 while(v.positions.slice(0,16).includes(null))v=addItem(v,'dagger')
 const old=structuredClone(v)
 assert.equal(typeof transfer(v,slot,mainSlot),'string')
 assert.deepEqual(v,old)
 const fresh=addItem(starter({off:'shield'}),'dual_dagger')
 const next=transfer(fresh,slot,mainSlot)
 assert.equal(equipment(next).main,'dual_dagger');assert(lockedOff(next))
 assert.equal(instance(next,offSlot),undefined)
 assert.deepEqual(next.positions.filter(Boolean).sort(),fresh.positions.filter(Boolean).sort())
})
function bounds(id,index=0,move=0){
 const poses=clips[combos[id].steps[index].clip].frames
 const active=poses.slice(poses.findIndex(p=>p.event==='hit_start'),poses.findIndex(p=>p.event==='hit_end'))
 const point=([x,y])=>({x:x-50+move,y:y-95})
 const blades=active.map(p=>({hand:point(p.main),tip:point(attachment(id,p).tip),radius:2}))
 return Array.from({length:90},(_,x)=>blades.some((b,j)=>sweptBlade(blades[j-1]??b,b,targetBox(x))))
}
test('standing punch and Sword cut have identical target-distance boundaries',()=>{
 assert.equal(profiles.cestus.reach,profiles.melee_1h.reach)
 assert.equal(profiles.fist.reach,20)
 const ref=bounds('melee_1h')
 assert.deepEqual(bounds('cestus').slice(2),ref.slice(2))
 assert.equal(bounds('cestus',1).lastIndexOf(true),ref.lastIndexOf(true))
 assert.equal(bounds('dagger').lastIndexOf(true),ref.lastIndexOf(true)-8)
 assert(Math.abs(bounds('dagger',2,swordEdge*.15).lastIndexOf(true)-ref.lastIndexOf(true))<=1)
 assert.equal(bounds('cestus',2).lastIndexOf(true),ref.lastIndexOf(true))
 assert(Math.abs(duration('dagger')-duration('melee_1h')/1.35)<1e-8)
})
for(const [main,n] of [['cestus',3],['dagger',3],['dual_dagger',4]])test(main+' registers once per strike even with overlapping lanes',()=>{
 const a=new Encounter({...trainingDefaults,hp:1000},()=>{},()=>.4)
 a.reset();a.dummyX=40
 let hits=0,wear=0
 a.onWear=()=>wear++
 const combat=createCombat(e=>{
  if(e.type==='combo_step')a.begin(e.comboId)
  if(e.type==='hit_start'){
   a.openWindow(e.step.motion,e.step.damage,e.step.push,main)
   const blade={hand:{x:26,y:-50},tip:{x:46,y:-50},radius:2}
   const before=a.vitals.dummyHealth
   a.swing(blade);const after=a.vitals.dummyHealth
   a.swing(blade,1);a.swing(blade)
   assert(after<before);assert.equal(a.vitals.dummyHealth,after);hits++
  }
  if(e.type==='hit_end')a.closeWindow()
 })
 combat.press({main});combat.advance(2000)
 assert.equal(hits,n);assert.equal(wear,1)
})

test('Shadow Dance repeats four hits as secondary echoes, Twin Fang alternates and amplifies',()=>{
 const a=new Encounter({...trainingDefaults,hp:1000},()=>{},()=>.4)
 a.reset()
 const p=a.powers
 p.sync({LT15:1});p.dodge()
 for(let id=0;id<4;id++)p.hit({id,type:'physical',final:id===3},20,false,{})
 assert.deepEqual(p.pending.map(q=>q.amount),[10,10,10,10])
 p.sync({LT16:1})
 const t=p.target
 t.clear()
 p.hit({type:'physical'},15,false,{})
 assert.deepEqual(t.meters.map(m=>m.key),['poison'])
 p.hit({type:'physical'},15,false,{})
 assert.deepEqual(t.meters.map(m=>m.key),['poison','slow'])
 t.build('poison',0,true);t.build('slow',0,true)
 const hit={raw:100};p.impact(hit)
 assert.equal(hit.raw,135)
})
