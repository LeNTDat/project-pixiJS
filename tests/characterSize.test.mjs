import test from 'node:test'
import assert from 'node:assert/strict'
import {characterSize as rig,portraitFrame,portraitRect} from '../src/pixi/characterSize.ts'

test('idle body and approved projection retain the same ground and pose',()=>{
 assert.deepEqual(rig.ground,[50,95])
 assert.equal(rig.height,89)
 assert.deepEqual(rig.shoulder,[50,35])
 const [l,t,w,h]=portraitRect()
 const {x,y,width,height}=portraitFrame
 assert(Math.abs(w/width-.8)<1e-10)
 assert(Math.abs(h/height-.8)<1e-10)
 for(const [px,py] of [rig.ground,rig.shoulder,rig.pelvis,...rig.ankles,...rig.nearArm,...rig.farArm]){
  assert(Math.abs(l+(px-x)*w/width-(-4+(px+12)*.8))<1e-8)
  assert(Math.abs(t+(py-y)*h/height-(9+(py+12)*.8))<1e-8)
 }
})
