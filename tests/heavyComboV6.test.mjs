import test from 'node:test'
import assert from 'node:assert/strict'
import {clips,createCombat} from '../src/pixi/combat.ts'
import {combos} from '../src/pixi/balance.ts'

const kit={main:'great_hammer'}
function scenario(){
 let now=0
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,undefined,undefined,()=>now)
 const advance=(ms)=>{now+=ms;c.advance(ms)}
 return {c,events,advance}
}

test('Hammer has two stages and keeps the shoulder window open for 2 seconds',()=>{
 const {c,events,advance}=scenario()
 assert.equal(combos.great_hammer.steps.length,2)
 c.press(kit);advance(950);c.settle()
 assert.equal(c.clip,'mc_gh_ready');assert(c.ready)
 assert.deepEqual(events.filter(e=>e.type==='hit_start').map(e=>e.comboStep),[1])
 advance(1999);assert(c.ready)
 assert(c.press(kit));assert.equal(c.clip,'mc_gh_slam')
 assert(!c.canBuffer)
 advance(1150);assert(c.mustReturn)
 c.settle();assert(c.returning);assert(!c.press(kit))
 advance(2000);assert.equal(c.clip,null)
 assert.deepEqual(events.filter(e=>e.type==='hit_start').map(e=>[e.comboStep,e.final]),[[1,false],[2,true]])
 assert.equal(events.filter(e=>e.type==='ground_impact').length,1)
})
test('Hammer expires into a passive vertical drop and accepts no stale continuation',()=>{
 const {c,events,advance}=scenario()
 c.press(kit);advance(950);c.settle()
 advance(2000)
 assert.equal(c.clip,'mc_gh_timeout');assert(c.returning);assert(!c.canBuffer)
 assert(!c.press(kit))
 const drop=clips.mc_gh_timeout.frames
 assert(drop.some(p=>p.planted&&p.angle===90))
 assert(drop.every(p=>!p.event&&!p.ground))
 advance(2000);assert.equal(c.clip,null)
 assert.equal(events.filter(e=>e.type==='hit_start').length,1)
 assert.equal(events.filter(e=>e.type==='ground_impact').length,0)
 c.press(kit);assert.equal(c.clip,'mc_gh_rise')
})
test('Sword only embeds full-length vertical poses and masks a monotonic extraction',()=>{
 const poses=clips.mc_gs_impale.frames
 assert.equal(poses.filter(p=>p.event==='hop').length,0)
 const embedded=poses.filter(p=>p.embedded)
 assert(embedded.every(p=>p.angle===90&&p.depth===1))
 const lift=clips.mc_gs_return_impale.frames
 assert(lift[0].embedded)
 assert(lift.slice(0,4).every((p,i)=>i===0||p.main[1]<lift[i-1].main[1]))
 assert(lift.every(p=>!p.event&&!p.ground))
})


test('Hammer timeout waits for an ordinary landing without emitting impact damage',()=>{
 let now=0,grounded=true
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,undefined,()=>grounded,()=>now)
 c.press(kit);now=950;c.advance(950);c.settle()
 grounded=false;now=3000;c.advance(2050)
 c.advance(5000)
 assert.equal(c.clip,'mc_gh_timeout')
 assert.equal(c.frame,clips.mc_gh_timeout.frames.findIndex(p=>p.land)-1)
 grounded=true;c.advance(1)
 assert(clips.mc_gh_timeout.frames[c.frame].land)
 c.advance(5000)
 assert.equal(c.clip,null)
 assert.equal(events.filter(e=>e.type==='hit_start').length,1)
 assert.equal(events.filter(e=>e.type==='ground_impact').length,0)
})

