import {GuardMotion,shieldLevel} from '../src/pixi/guardMotion.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {ResourceQuote,messages} from '../src/pixi/resourceQuote.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {colors} from '../src/pixi/enemyStats.ts'
import {attachment} from '../src/pixi/attachment.ts'
import {clips} from '../src/pixi/combat.ts'
import {combos} from '../src/pixi/balance.ts'
import {polearmBlade,sweptBlade} from '../src/pixi/rules.ts'
import poses from '../src/assets/guard/poses.json' with {type:'json'}

test('repeated rejections do not restart a visible message',()=>{
 for(const [kind,text] of Object.entries(messages)){
  const quote=new ResourceQuote()
  quote.reject(kind,0)
  quote.reject(kind,1300)
  assert.equal(quote.sample(1320).text,text)
  assert.equal(quote.start,0)
  assert(!quote.sample(1500))
 }
})
test('heavy ready and impact preserve the full vertical weapon and ground contact',()=>{
 for(const [id,length] of [['melee_2h',74],['great_hammer',68],['great_axe',69]]){
  for(const pose of poses[id].filter(f=>['Ready','Impact'].includes(f.phase))){
   assert.equal(pose.angle,90)
   assert.equal(pose.mount[1]+length,94)
   assert.equal(pose.main[0],pose.off[0])
   assert(pose.main[1]>pose.off[1])
  }
 }
})
const targets=[...colors.map(c=>['Slime',c,'natural']),['Goblin','Warrior','sword'],['Orc','Berserker','smash'],['Dummy']]
for(const facing of [1,-1])for(const [species,profile,kit] of targets){
 test('polearm 1, 2 and both final thrusts '+facing+' '+species+' '+profile,()=>{
  const arena=new Encounter(trainingDefaults,()=>{},()=>.5)
  const m=arena.enemies
  m.rng=()=>.5
  let count=0
  if(species==='Dummy'){
   arena.dummyX=75*facing
   arena.onFeedback=()=>count++
  }else{
   const e=m.spawn({species,profile,kit,level:1,rank:'Normal'},75*facing,true)
   e.hp=10000
   m.onFeedback=()=>count++
  }
  const world=([x,y])=>({x:(x-50)*facing,y:y-95})
  const results=[]
  for(const step of combos.polearm.steps)for(const clip of step.clips){
   const frames=clips[clip].frames
   const at=i=>{
    const p=frames[i]
    return polearmBlade(world(p.main),world(clip==='pole_drive'?attachment('polearm',p).tip:p.impact))
   }
   arena.begin()
   const start=frames.findIndex(p=>p.event==='hit_start')
   const end=frames.findIndex(p=>p.event==='hit_end')
   arena.openWindow(step.motion,step.damage,step.push,'polearm',step.contacts)
   for(let i=start;i<end;i++){
    arena.swing(at(i),0,i===start?at(i-1):undefined)
    arena.swing(at(i))
   }
   arena.closeWindow()
   results.push(count)
  }
  assert.deepEqual(results,[1,2,3,4])
 })
}
test('spearhead lower coverage does not extend horizontal reach or widen the shaft',()=>{
 const blade=polearmBlade({x:31,y:-51},{x:83,y:-51})
 assert(!sweptBlade(blade,blade,{x:86,y:-36,w:45,h:36}))
 assert(!sweptBlade(blade,blade,{x:34,y:-36,w:12,h:36}))
 assert(sweptBlade(blade,blade,{x:75,y:-36,w:12,h:36}))
})

for(const id of ['great_hammer','melee_2h','great_axe']){
 test(id+' guard plays each transition, releases through idle and yields to interruption',()=>{
  const motion=new GuardMotion()
  const frames=poses[id]
  const expected=id==='great_hammer'?[12,2,3,10]:[10,2,3,8]
  assert.deepEqual(['Entry','Ready','Impact','Recovery'].map(p=>frames.filter(f=>f.phase===p).length),expected)
  const shape=({mount,angle,main,off,lean,dip,stance})=>[mount,angle,main,off,lean,dip,stance]
  assert.deepEqual(shape(frames[0]),shape(frames.at(-1)))
  for(let i=1;i<frames.length;i++)assert.notDeepEqual(shape(frames[i-1]),shape(frames[i]))
  motion.begin(id,0)
  let t=0
  for(const f of frames.filter(f=>['Entry','Ready'].includes(f.phase))){
   assert.equal(motion.sample(t).slot,f.slot)
   t+=f.ms
  }
  motion.finish(900,false)
  assert.equal(motion.sample(900).phase,'Recovery')
  assert.equal(motion.sample(1250),undefined)
  motion.begin(id,2000)
  motion.finish(2450,true)
  t=2450
  for(const f of frames.filter(f=>['Impact','Recovery'].includes(f.phase))){
   assert.equal(motion.sample(t).slot,f.slot)
   t+=f.ms
  }
  assert.equal(motion.sample(t),undefined)
  motion.begin(id,3000)
  motion.finish(3050,true)
  assert.equal(motion.sample(3150).phase,'Impact')
  motion.clear()
  assert.equal(motion.sample(3151),undefined)
 })
}

for(const id of ['great_hammer','melee_2h','great_axe']){
 test(id+' shield follows lowering and front contact even on early impact',()=>{
  const frames=poses[id]
  const entry=frames.filter(f=>f.phase==='Entry')
  const levels=entry.map(shieldLevel)
  assert.equal(levels[0],0)
  assert(levels.at(-1)>0)
  assert(levels.every((a,i)=>a<1&&(!i||a>=levels[i-1])))
  for(const f of frames.filter(f=>['Ready','Impact'].includes(f.phase))){
   assert(f.planted&&f.angle===90&&f.lean<=2)
   assert.equal(shieldLevel(f),1)
   assert(shieldLevel({...f,planted:false})<1)
  }
  const motion=new GuardMotion()
  motion.begin(id,0)
  motion.finish(40,true)
  for(let t=40;t<=136;t+=8){
   const f=motion.sample(t)
   assert.equal(shieldLevel(f)===1,f.phase==='Impact')
  }
 })
}
