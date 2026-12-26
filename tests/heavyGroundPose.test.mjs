import test from 'node:test'
import assert from 'node:assert/strict'
import {clips} from '../src/pixi/combat.ts'
import {combos} from '../src/pixi/balance.ts'

for(const [main,attack,returnClip,step,hit,oldGrip,penalty] of [
 ['great_hammer','mc_gh_slam','mc_gh_return_ground',1,5,[67,62],250],
 ['great_axe','mc_ga_chop','mc_ga_return_full',2,12,[71,60],350],
]){
 test(main+' holds a low grounded grip and visibly lifts with the same damage window',()=>{
  const frames=clips[attack].frames
  const impact=frames[hit]
  assert.equal(impact.event,'hit_start')
  assert.equal(impact.ground,true)
  assert.deepEqual(impact.hitMain,oldGrip)
  assert.equal(combos[main].steps[step].recovery,penalty)
  assert(impact.angle>=25&&impact.angle<=35)
  assert(impact.main[1]>=55&&impact.off[1]>=51)
  assert.equal(impact.depth,1)
  const pitch=impact.angle*Math.PI/180
  for(const hand of main==='great_axe'?[impact.main]:[impact.main,impact.off]){
   const [x,y]=hand.map((n,i)=>n-impact.weaponMount[i])
   assert(Math.abs(y*Math.cos(pitch)-x*Math.sin(pitch))<1)
  }
  for(const p of frames.slice(hit)){
   assert.deepEqual(p.weaponMount,impact.weaponMount)
   assert.deepEqual(p.main,impact.main)
   assert.deepEqual(p.off,impact.off)
  }
  const recovery=clips[returnClip].frames
  assert.deepEqual(recovery[0].weaponMount,impact.weaponMount)
  assert(recovery[2].weaponMount[1]<impact.weaponMount[1]-8)
  assert(recovery.every(p=>!p.ground&&!p.event))
 })
}

