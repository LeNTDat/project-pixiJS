import test from 'node:test'
import assert from 'node:assert/strict'
import {createCombat} from '../src/pixi/combat.ts'
import {combos,comboTiming} from '../src/pixi/balance.ts'

for(const [main,profile] of Object.entries(combos)){
 test(main+' only starts a numbered melee step on a new press',()=>{
  let now=0
  const events=[]
  const c=createCombat(e=>events.push(e),undefined,undefined,undefined,()=>now)
  for(let i=0;i<profile.steps.length;i++){
   c.press({main})
   assert.equal(c.canBuffer,false)
   c.press({main});c.advance(3000);c.advance(3000)
   assert.equal(c.clip,null)
   assert.equal(events.filter(e=>e.type==='combo_step').length,i+1)
   now+=comboTiming.resetMs-1
  }
  assert.deepEqual(events.filter(e=>e.type==='hit_start').map(e=>e.clip),profile.steps.flatMap(step=>step.clips))
  assert.equal(new Set(events.map(e=>e.comboId)).size,1)
  c.press({main})
  assert.equal(events.at(-1).comboStep,1)
 })
}

test('elapsed window, defensive cancellation and loadout reset restart the chain',()=>{
 let now=0,defend=false
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,()=>defend,undefined,()=>now)
 c.press({main:'melee_1h'})
 while(!c.canBuffer)c.advance(1)
 assert.equal(events.at(-1).type,'hit_start')
 c.advance(2000);now+=comboTiming.resetMs
 c.press({main:'melee_1h'})
 assert.equal(events.at(-1).comboStep,1)
 defend=true;c.advance(2000);defend=false
 c.press({main:'melee_1h'})
 assert.equal(events.at(-1).comboStep,1)
 c.advance(2000);c.clearChain()
 c.press({main:'melee_1h'})
 assert.equal(events.at(-1).comboStep,1)
})

test('ground impale waits for ordinary landing and opens exactly one window',()=>{
 let grounded=true
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,undefined,()=>grounded,()=>0)
 for(let i=0;i<2;i++){c.press({main:'melee_2h'});c.advance(2000)}
 grounded=false;c.press({main:'melee_2h'});c.advance(5000)
 assert(c.clip)
 assert.equal(events.filter(e=>e.type==='ground_impact').length,1)
 grounded=true;c.advance(1)
 assert.equal(events.filter(e=>e.type==='ground_impact').length,2)
 assert.equal(events.filter(e=>e.comboStep===3&&e.type==='hit_start').length,1)
 c.advance(200);assert(c.clip)
 c.advance(2000);assert.equal(c.clip,null)
})

test('Spear finisher opens after a 200 ms preparation',()=>{
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,undefined,undefined,()=>0)
 for(let i=0;i<2;i++){c.press({main:'spear'});c.advance(2000)}
 c.press({main:'spear'});c.advance(199)
 assert(!events.some(e=>e.comboStep===3&&e.type==='hit_start'))
 c.advance(1)
 assert(events.some(e=>e.comboStep===3&&e.type==='hit_start'))
})
