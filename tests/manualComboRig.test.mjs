import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import rig from '../src/assets/manual-combo/rig.json' with {type:'json'}
import {combos} from '../src/pixi/balance.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'

test('manual combo rig matches both sheets and has one active window per authored clip',()=>{
 const slots=[]
 for(const [name,clip] of Object.entries(rig.clips)){
  const passive=/return|drag|_air|_ready|_timeout|_carry/.test(name)
  assert.deepEqual(clip.frames.flatMap(p=>p.event?.startsWith('hit_')?[p.event]:[]),passive?[]:['hit_start','hit_end'])
  assert(clip.frames.every(p=>p.ms>0))
  slots.push(...clip.frames.map(p=>p.slot))
 }
 assert.deepEqual(slots,Array.from({length:slots.length},(_,i)=>i))
 for(const [name,w,h] of [['arms',800,rig.armHeight],['effects',1600,rig.effectHeight]]){
  const image=readFileSync(new URL('../src/assets/manual-combo/'+name+'.png',import.meta.url))
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[w,h])
 }
})
test('multi-hit finisher splits base damage and knockback before mitigation',()=>{
 const a=new Encounter(trainingDefaults,()=>{},()=>.5)
 for(const main of ['melee_1h','dual_dagger','polearm','cestus']){
  const step=combos[main].steps[2]
  a.begin();a.openWindow(step.motion,step.damage,step.push,main,1)
  const {raw,power}=a.strike
  a.begin();a.openWindow(step.motion,step.damage,step.push,main,step.contacts,step.contacts/step.clips.length)
  assert.equal(a.strike.raw*step.contacts,raw)
  assert.equal(a.strike.power*step.contacts,power)
  if(main==='dual_dagger'){
   assert.equal(a.strike.raw,a.parallelStrike.raw)
   assert.notEqual(a.strike.hit,a.parallelStrike.hit)
  }
 }
})

