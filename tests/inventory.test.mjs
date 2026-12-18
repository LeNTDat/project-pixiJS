import { test } from 'node:test'
import assert from 'node:assert/strict'
import {starter,restore,transfer,weights,slots,bagSize,mainSlot,offSlot,lockedOff,catalog,fullMessage,instance,equipment} from '../src/pixi/inventory.ts'
import {derive,attributes,resolve,power} from '../src/pixi/rules.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'

const stats=derive(attributes)
const index=(inv,name)=>inv.positions.indexOf('starter-'+name)
function move(inv,a,b){
  const next=transfer(inv,a,b)
  assert.notEqual(typeof next,'string')
  assert.deepEqual(next.positions.filter(Boolean).sort(),inv.items.map(i=>i.id).sort())
  assert.equal(weights(next,stats).total,weights(inv,stats).total)
  return next
}
test('all cells, occupied swaps, invalid drops, recovery and migration',()=>{
  let inv=starter()
  assert.equal(inv.items.length,8)
  assert.equal(weights(inv,stats).total,27.5)
  assert.equal(inv.positions.length,27)
  for(let i=1;i<16;i++) inv=move(inv,i-1,i)
  assert.equal(typeof transfer(inv,mainSlot,bagSize),'string')
  assert.equal(typeof transfer(inv,0,99),'string')
  assert.deepEqual(restore(JSON.parse(JSON.stringify(inv))),inv)
  const broken=structuredClone(inv)
  broken.positions[1]=broken.positions[0]
  broken.items.push(broken.items[0],{id:'bad',definition:'unknown'})
  const repaired=restore(broken)
  assert.equal(new Set(repaired.positions.filter(Boolean)).size,8)
  assert.equal(repaired.items.length,8)
  assert.equal(equipment(restore({main:'wand',off:'spellbook'})).off,'spellbook')
})
test('all eleven equipment sockets with test-only fixtures and both ring destinations',()=>{
  let inv=starter()
  slots.forEach((slot,i)=>{
    const id='fixture'+i
    catalog[id]={slot:slot.startsWith('Ring')?'Ring':slot,name:id,weight:1}
    inv.items.push({id,definition:id})
    const empty=inv.positions.indexOf(null)
    inv.positions[empty]=id
    inv=move(inv,empty,bagSize+i)
    assert.equal(instance(inv,bagSize+i).id,id)
  })
  inv=move(inv,bagSize+5,bagSize+6)
  assert.equal(instance(inv,bagSize+5).id,'fixture6')
  slots.forEach((_,i)=>delete catalog['fixture'+i])
})
test('all two-handed profiles reserve the off-hand, then unlock on one-handed equip',()=>{
  for(const weapon of ['melee_2h','staff','bow','crossbow']){
    let inv=starter({off:'shield'})
    inv=move(inv,index(inv,weapon),mainSlot)
    assert(lockedOff(inv))
    assert.equal(inv.positions[offSlot],null)
    assert.equal(typeof transfer(inv,index(inv,'shield'),offSlot),'string')
    inv=move(inv,index(inv,'wand'),mainSlot)
    inv=move(inv,index(inv,'shield'),offSlot)
    assert.equal(equipment(inv).off,'shield')
  }
})
test('atomic full bag, with and without a displaced main hand',()=>{
  for(const enabled of [true,false]){
    let inv=starter({enabled,off:'spellbook'})
    while(inv.positions.slice(0,16).includes(null)){
      const id='extra'+inv.items.length
      inv.items.push({id,definition:'wand'})
      inv.positions[inv.positions.indexOf(null)]=id
    }
    const before=structuredClone(inv)
    const from=index(inv,'staff')
    if(enabled)assert.equal(transfer(inv,from,mainSlot),fullMessage)
    else assert.equal(instance(move(inv,from,mainSlot),from).definition,'spellbook')
    assert.deepEqual(inv,before)
  }
})
test('weight boundaries, critical caps, order, no duplicate rolls',()=>{
  for(const [ratio,label] of [[.5,'Light'],[.8,'Normal'],[1,'Heavy'],[1.1,'Overweight']])
    assert.equal(weights(starter(),{carryWeight:27.5/ratio}).category,label)
  const cap=derive(attributes,undefined,{criticalChance:500,criticalDamage:600})
  assert.equal(cap.criticalChance,65)
  assert.equal(cap.criticalDamage,300)
  const attack={owner:'player',raw:40,hit:new Set(),type:'physical',criticalChance:65,criticalDamage:300,power:20}
  let calls=0
  const hit=()=>resolve(attack,'dummy',stats,false,'shield',true,()=>{calls++;return .64})
  const result=hit()
  assert(result.critical)
  assert.equal(result.damage,30)
  assert(Math.abs(result.push-10/1.15)<1e-9)
  assert.equal(hit(),undefined)
  assert.equal(calls,1)
  for(const [dodge,timed,accuracy] of [[true,false,100],[false,true,100],[false,false,0]]){
    const zero=resolve({...attack,hit:new Set(),accuracy},'dummy',stats,dodge,'shield',true,()=>.5,timed)
    assert.equal(zero.push??0,0)
    assert.equal(zero.damage,0)
  }
})
test('knockback scales, pushes away once, and integrates independently of frame rate',()=>{
  assert.equal(power('heavy_smash',attributes),33)
  assert.equal(power('bow',{...attributes,DEX:20}),14)
  assert.equal(power('wand',{...attributes,INT:20}),13)
  for(const dir of [-1,1])for(const frames of [1,12,60]){
    const arena=new Encounter(trainingDefaults,()=>{},()=>.5)
    const player={x:0,y:0,guard:'none',rollMs:-1,height:88,facing:dir}
    const blade={hand:{x:25*dir,y:-50},tip:{x:0,y:-50},radius:3}
    const attack={owner:'dummy',raw:12,power:18,type:'physical',hit:new Set()}
    for(let i=0;i<2;i++)arena.receiveMelee(attack,blade,blade,40*dir,player)
    for(let i=0;i<frames;i++)player.x+=arena.advancePush(180/frames,player.x,250)
    assert(Math.abs(player.x+dir*18/1.15)<1e-6)
    assert.equal(arena.advancePush(100,player.x,250),0)
  }
})
