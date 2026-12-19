import test from 'node:test'
import assert from 'node:assert/strict'
import {ballisticAim,blendAngle} from '../src/pixi/ballisticAim.ts'
import {ballistics} from '../src/pixi/balance.ts'
import {launch} from '../src/pixi/trajectory.ts'
import {rotate} from '../src/pixi/aim.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'

for(const [kind,{speed,gravity:g}] of Object.entries(ballistics)){
 const bow=kind==='bow',pivot=bow?[51,39]:[52,39],tip=bow?[78.5,39.5]:[88.5,44.5]
 for(const facing of [-1,1])test(kind+' loaded tip and launch velocity, facing '+facing,()=>{
  for(const dx of [50,100,200,300,400,speed*speed/g,1.5*speed*speed/g,.01,0,-100]){
   for(const dy of [-110,0,80]){
    const target=[pivot[0]+dx+5,pivot[1]+dy-4]
    const s=ballisticAim(kind,target,5,-4)
    const p=rotate(tip,pivot,s.angle)
    assert(Math.hypot(s.origin[0]-p[0]-5,s.origin[1]-p[1]+4)<1e-6)
    assert(Math.abs(Math.hypot(s.vx,s.vy)-speed)<1e-6)
    const delta=Math.atan2(s.vy,facing*s.vx)-Math.atan2(Math.sin(s.angle),facing*Math.cos(s.angle))
    assert(Math.abs(Math.sin(delta/2))<1e-6)
    if(dx>=50&&dx<=400&&dy===0)assert(s.reachable)
    if(dx>speed*speed/g&&dy===0)assert(!s.reachable)
    if(s.reachable){
     const ref=launch(target[0]-s.origin[0],target[1]-s.origin[1],speed,g,1)
     assert(Math.hypot(ref.vx-s.vx,ref.vy-s.vy)<.001)
    }
   }
  }
 })
 test(kind+' maximum range from the rotated muzzle and fast projectiles',()=>{
  for(const v of [speed,speed*1.3]){
   const a=-Math.PI/4,p=rotate(tip,pivot,a)
   const s=ballisticAim(kind,[p[0]+v*v/g,p[1]],0,0,v)
   assert(s.reachable)
   const t=(p[0]+v*v/g-s.origin[0])/s.vx
   assert(Math.abs(s.origin[1]+s.vy*t+g*t*t/2-p[1])<1e-5)
  }
 })
 test(kind+' actual encounter receives mirrored launch and preserves gravity',()=>{
  const arena=new Encounter(trainingDefaults,()=>{})
  arena.begin()
  const s=ballisticAim(kind,[350,39])
  arena.release(kind,{x:50-s.origin[0],y:s.origin[1]-95},-1,{x:-300,y:-56},{vx:-s.vx,vy:s.vy})
  assert.equal(arena.shots.length,1)
  const p=arena.shots[0]
  assert.deepEqual([p.vx,p.vy,p.gravity],[-s.vx,s.vy,g])
 })
}
test('angle transition takes the short path at the wrap boundary',()=>{
 assert(Math.abs(blendAngle(3.13,-3.13,.5)-Math.PI)<1e-7)
})
