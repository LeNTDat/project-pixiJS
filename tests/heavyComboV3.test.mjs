import test from 'node:test'
import assert from 'node:assert/strict'
import {combos,impaleShockwave} from '../src/pixi/balance.ts'
import {clips,createCombat} from '../src/pixi/combat.ts'

test('approved Sword overhead and Hammer slam retain their active and contact frames',()=>{
 for(const [clip,frame,grip] of [['mc_gs_down',5,[72,62]],['mc_gh_slam',5,[67,62]]]){
  const frames=clips[clip].frames
  assert.equal(frames.findIndex(p=>p.event==='hit_start'),frame)
  assert.equal(frames.findIndex(p=>p.event==='hit_end'),7)
  assert.deepEqual(frames[frame].hitMain??frames[frame].main,grip)
  assert(frames[frame].ground)
 }
})
test('Impale uses the configured grounded impact, without a hop and without a damage window during return',()=>{
 let grounded=true
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,undefined,()=>grounded,()=>0)
 for(const step of combos.melee_2h.steps.slice(0,2)){
  c.press({main:'melee_2h'});c.advance(step.ms+step.recovery)
 }
 events.length=0
 c.press({main:'melee_2h'});grounded=false
 c.advance(impaleShockwave.impactMs+20)
 assert.deepEqual(events.map(e=>e.type),['combo_step'])
 grounded=true;c.advance(1)
 assert.deepEqual(events.map(e=>e.type),['combo_step','ground_impact','hit_start'])
 assert.equal(events.at(-1).step.shockwave,impaleShockwave)
 c.advance(5000);c.settle();assert(c.returning)
 c.advance(5000)
 assert.deepEqual(events.map(e=>e.type),['combo_step','ground_impact','hit_start','hit_end','attack_end','return_end'])
})


test('Great Sword counter and third click share the grounded strike and extraction',()=>{
 for(const counter of [false,true]){
  const events=[]
  const c=createCombat(e=>events.push(e),undefined,undefined,()=>true,()=>0)
  const kit={main:'melee_2h'}
  if(!counter)for(let n=0;n<2;n++){c.press(kit);c.advance(2000)}
  events.length=0
  c.press(kit,undefined,counter)
  assert.equal(c.clip,'mc_gs_impale')
  assert.equal(c.boundaries.at(-1),1200)
  c.advance(549)
  assert.deepEqual(events.map(e=>e.type),['combo_step'])
  c.advance(1)
  assert.deepEqual(events.map(e=>e.type),['combo_step','ground_impact','hit_start'])
  const impact=clips.mc_gs_impale.frames[c.frame]
  assert(impact.ground&&impact.embedded&&impact.groundFx)
  assert.equal(impact.impact[0],64)
  assert.equal(impact.impact[1],95)
  c.advance(2000);c.settle()
  assert.equal(c.clip,'mc_gs_return_impale')
  c.advance(2000)
  assert.equal(events.filter(e=>e.type==='hit_start').length,1)
  assert(!events.some(e=>e.type==='hop'))
 }
 const strike=clips.mc_gs_impale.frames
 assert(strike.every(f=>f.planted&&f.depth===1&&f.stance[1]===8&&f.stance[2]===-5))
 for(const f of strike.filter(f=>f.embedded)){
  // Blade from guard to tip spans 66 source pixels. Tip touches at mount y=20.
  const fraction=(f.weaponMount[1]-20)/66
  assert(fraction>=.4&&fraction<=.5)
 }
})
