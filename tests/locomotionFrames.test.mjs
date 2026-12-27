import test from 'node:test'
import assert from 'node:assert/strict'
import {createLocomotionPlayback,frameTimes,strideFrame} from '../src/pixi/locomotionFrames.ts'
import approved from '../src/assets/characters/locomotion-v2/animations.json' with {type:'json'}
const walk=Array(8).fill(100)
test('a tiny backward stride cannot round to the nonexistent frame after the walk clip',()=>{
 const delta=-Number.EPSILON/4
 const old=delta-Math.floor(delta)
 assert.equal(walk.findIndex((_,i)=>(i+1)*100>old*800),-1)
 assert.deepEqual(strideFrame(0,delta*800,walk),{phase:delta,index:7})
})

test('approved gait advances by signed distance and stops at a boundary',()=>{
 const gait=createLocomotionPlayback(approved.clips)
 const start=gait.step('walk',0,16)
 assert.equal(start.index,0)
 const walked=gait.step('walk',9,150)
 assert.ok(walked.index>0)
 assert.deepEqual(gait.step('walk',0,100),walked)
 assert.ok(Math.abs(gait.step('walk',-9,150).phase)<1e-12)
 gait.reset()
 assert.equal(gait.step('run',-0.01,16).index,approved.clips.run.frames.length-1)
})

test('distance-based gait is consistent across tick rates and bounded at high speed',()=>{
 for(const name of ['walk','run']){
   const speed=approved.clips[name].referenceSpeed
   const coarse=createLocomotionPlayback(approved.clips)
   const fine=createLocomotionPlayback(approved.clips)
   const expected=coarse.step(name,speed*.2,200)
   let actual
   for(let i=0;i<20;i++) actual=fine.step(name,speed*.01,10)
   assert.equal(actual.index,expected.index)
   assert.ok(Math.abs(actual.phase-expected.phase)<1e-12)
   assert.equal(createLocomotionPlayback(approved.clips).step(name,10000,16).index,0)
 }
})

test('walk and run preserve the support side and phase through an idle pause',()=>{
 const gait=createLocomotionPlayback(approved.clips)
 const walk=gait.step('walk',26,500)
 const run=gait.step('run',0,16)
 assert.equal(approved.clips.walk.frames[walk.index].support,'right')
 assert.equal(approved.clips.run.frames[run.index].support,'right')
 assert.deepEqual(gait.step('run',0,50),run)
 assert.ok(Math.abs(gait.step('walk',0,16).phase-walk.phase)<1e-12)
 gait.reset()
 assert.equal(gait.step('walk',0,16).index,0)
})

test('authored frame weights, push-offs and airborne frames survive runtime registration',()=>{
 for(const [name,source] of Object.entries(approved.clips)){
   assert.deepEqual(source.frames.filter(f=>f.contact).map(f=>f.support),['left','right'])
   assert.deepEqual(source.frames.filter(f=>f.pushOff).map(f=>f.support),['left','right'])
   assert.equal(source.frames.filter(f=>f.airborne).length,name==='run'?2:0)
 }
 const source={...approved.clips.walk,measuredStridePx:48,frames:[
   {...approved.clips.walk.frames[0],ms:100},
   {...approved.clips.walk.frames[5],ms:700},
 ]}
 const gait=createLocomotionPlayback({walk:source,run:approved.clips.run})
 assert.equal(gait.step('walk',5,100).index,0)
 assert.equal(gait.step('walk',2,100).index,1)
})
test('stride survives full cycles, direction reversal and shorter or unavailable clips',()=>{
 assert.equal(strideFrame(0,800,walk).index,0)
 assert.equal(strideFrame(0,-100,walk).index,7)
 assert.equal(strideFrame(0,-100.01,walk).index,6)
 assert.equal(strideFrame(.95,0,[80,80]).index,1)
 assert.equal(strideFrame(.95,0,frameTimes([])).index,0)
 assert.equal(strideFrame(Number.NaN,0,walk).index,0)
 assert.deepEqual(frameTimes([0,10,Infinity]),[100,10,100])
})

