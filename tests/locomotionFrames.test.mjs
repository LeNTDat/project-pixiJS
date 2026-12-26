import test from 'node:test'
import assert from 'node:assert/strict'
import {frameTimes,strideFrame} from '../src/pixi/locomotionFrames.ts'
const walk=Array(8).fill(100)
test('a tiny backward stride cannot round to the nonexistent frame after the walk clip',()=>{
 const delta=-Number.EPSILON/4
 const old=delta-Math.floor(delta)
 assert.equal(walk.findIndex((_,i)=>(i+1)*100>old*800),-1)
 assert.deepEqual(strideFrame(0,delta*800,walk),{phase:delta,index:7})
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

