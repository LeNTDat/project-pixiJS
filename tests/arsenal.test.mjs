import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,guards,weighted} from '../src/pixi/arsenal.ts'
import {starter,addItem,transfer,equipment,restore,weights,bonuses,mainSlot,offSlot,fullMessage} from '../src/pixi/inventory.ts'
import {attributes,derive,resolve} from '../src/pixi/rules.ts'
import {createCombat,clips} from '../src/pixi/combat.ts'
import {attachment} from '../src/pixi/attachment.ts'
import {combos} from '../src/pixi/balance.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
function wear(inv,id,slot){
  const next=addItem(inv,id)
  const worn=transfer(next,next.positions.indexOf(next.items.at(-1).id),slot)
  assert.equal(weights(worn,derive(attributes)).total,weights(next,derive(attributes)).total)
  return worn
}
for(const [main,w] of Object.entries(profiles))test(main+' equipment, timing and mirrored contacts',()=>{
  for(const off of Object.keys(guards)){
    let inv=wear(starter({enabled:false}),off,offSlot)
    if(main!=='fist')inv=wear(inv,main,mainSlot)
    assert.deepEqual(restore(JSON.parse(JSON.stringify(inv))),inv)
    const kit=equipment(inv)
    assert.equal(kit.main,main)
    assert.equal(kit.off,w.twoHanded?'none':off)
    const stats=derive(attributes,undefined,bonuses(inv))
    assert.equal(stats.maxMana,50+(w.twoHanded?0:guards[off].mana))
    assert.equal(stats.criticalChance,10+w.criticalChance)
    for(const dir of [-1,1]){
      const hits=[]
      const arena=new Encounter({...trainingDefaults,position:dir*(w.reach>50?43:26),hp:999},e=>hits.push(e),()=>.5)
      arena.setBonuses(bonuses(inv))
      arena.step(0,{x:0,y:0,height:88,guard:'none',rollMs:-1,facing:dir},250,-200)
      arena.begin()
      const c=createCombat(e=>{
        if(e.type==='combo_step')arena.begin()
        if(e.type==='hit_start')arena.openWindow(e.step.motion,e.step.damage,e.step.push,main,e.hits,e.lanes,e.final)
        if(e.type==='hit_end')arena.closeWindow()
        if(e.type.endsWith('_release'))arena.release(e.weapon,{x:0,y:-35},dir)
      },(clip,i)=>{
        const pose=clips[clip].frames[i]
        if(!pose.impact)return
        const world=([x,y])=>({x:dir*(x-50),y:y-95})
        const far=pose.side==='far',hand=far?pose.off:pose.main
        const tip=main==='cestus'||main==='fist'?attachment(main,{...pose,main:hand,impact:[hand[0]+1,hand[1]]}).tip:far?pose.second:pose.impact
        const blade={hand:world(hand),tip:world(tip),radius:w.twoHanded?4:2}
        arena.swing(blade);arena.swing(blade)
        if(pose.side==='both')arena.swing({hand:world(pose.off),tip:world(pose.second),radius:2},1)
      })
      if(w.speed){
        c.press(kit)
        if(main==='bow'){c.advance(450);c.release()}
        c.advance(w.duration-(main==='bow'?450:0)-1)
        assert.ok(c.clip)
        c.advance(1)
        assert.equal(c.clip,null)
      }else{
        for(let n=0;n<combos[main].steps.length;n++){
          c.press(kit);c.advance(2000)
          assert.equal(c.clip,null)
        }
      }
      if(w.speed){
        assert.equal(arena.shots.length,1)
        assert.equal(arena.shots[0].raw,w.base+weighted(main,attributes)+(w.cost&&!w.twoHanded?guards[off].magic:0))
        assert.equal(arena.vitals.mana,50-w.cost)
      }else{
        assert.ok(hits.length>0)
        assert.ok(hits.length<=combos[main].steps.reduce((sum,step)=>sum+step.contacts,0))
        assert.ok(999-arena.vitals.dummyHealth>0)
      }
    }
  }
})
test('bag capacity, unique instances and timed spherical guards',()=>{
  let inv=starter()
  for(let i=0;i<9;i++)inv=addItem(inv,'axe')
  assert.equal(new Set(inv.items.map(i=>i.id)).size,17)
  assert.equal(addItem(inv,'orb'),fullMessage)
  for(const [off,o] of Object.entries(guards))for(const front of [false,true]){
    const hit=resolve({owner:'dummy',raw:100,hit:new Set(),type:'physical'},'player',derive(attributes),false,off,front,()=>.9,true)
    assert.equal(hit.result,front||o.arc===360?'BLOCK':'HIT')
  }
})
