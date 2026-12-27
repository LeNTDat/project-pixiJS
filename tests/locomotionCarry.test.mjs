import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles} from '../src/pixi/arsenal.ts'
import {armorPose} from '../src/pixi/armorLocomotion.ts'
import {carryFrame,carryTranslation} from '../src/pixi/locomotionCarry.ts'
import approved from '../src/assets/characters/locomotion-v2/animations.json' with {type:'json'}
import manual from '../src/assets/manual-combo/rig.json' with {type:'json'}
import shoulders from '../src/assets/characters/combat/shoulders.json' with {type:'json'}

test('approved gait phase selects only existing carry and hammer drag exposures in either direction',()=>{
 for(const [gait,clip] of Object.entries(approved.clips)){
  for(const count of [shoulders[gait].length,manual.clips.mc_gh_drag.frames.length]){
   const frames=clip.frames.map((_,i)=>carryFrame(gait,i,count))
   assert.equal(frames[0],0)
   assert.equal(frames.at(-1),count-1)
   assert.deepEqual([...new Set(frames)],Array.from({length:count},(_,i)=>i))
  }
 }
})

test('the whole carrying assembly follows the shoulder without changing grip distances or hammer height',()=>{
 for(const weapon of Object.keys(profiles)){
  for(const [gait,clip] of Object.entries(approved.clips)){
   clip.frames.forEach((_,i)=>{
    const source=[49,38],target=armorPose(gait,i).shoulder
    const [dx,dy]=carryTranslation(weapon,source,target)
    const move=([x,y])=>[x+dx,y+dy]
    assert.equal(move(source)[0],target[0])
    assert.equal(move(source)[1],weapon==='great_hammer'?source[1]:target[1])
    const [main,off]=[[38,62],[64,47]].map(move)
    assert.deepEqual([off[0]-main[0],off[1]-main[1]],[26,-15])
   })
  }
 }
})
