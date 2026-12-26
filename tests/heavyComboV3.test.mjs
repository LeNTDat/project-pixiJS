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
test('Impale uses the configured grounded impact, after one hop and without a damage window during return',()=>{
 let grounded=true
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,undefined,()=>grounded,()=>0)
 for(const step of combos.melee_2h.steps.slice(0,2)){
  c.press({main:'melee_2h'});c.advance(step.ms+step.recovery)
 }
 events.length=0
 c.press({main:'melee_2h'});grounded=false
 c.advance(impaleShockwave.impactMs+20)
 assert.deepEqual(events.map(e=>e.type),['combo_step','hop'])
 grounded=true;c.advance(1)
 assert.deepEqual(events.map(e=>e.type),['combo_step','hop','ground_impact','hit_start'])
 assert.equal(events.at(-1).step.shockwave,impaleShockwave)
 c.advance(5000);c.settle();assert(c.returning)
 c.advance(5000)
 assert.deepEqual(events.map(e=>e.type),['combo_step','hop','ground_impact','hit_start','hit_end','attack_end','return_end'])
})

