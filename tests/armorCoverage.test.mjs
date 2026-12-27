import test from 'node:test'
import assert from 'node:assert/strict'
import {bodyRow,projectBody} from '../src/pixi/bodyProjection.ts'
import coverage from '../src/assets/characters/locomotion-v2/coverage.json' with {type:'json'}
import approved from '../src/assets/characters/locomotion-v2/animations.json' with {type:'json'}
import manual from '../src/assets/manual-combo/rig.json' with {type:'json'}
import arms from '../src/assets/characters/locomotion-v2/arm-fittings.json' with {type:'json'}
import {segmentRows} from '../src/pixi/armorLocomotion.ts'

test('ranged arm fitting records independent joints for the authored carrying and action clips',()=>{
 for(const clip of ['bow_draw','bow_aim','bow_release','crossbow_fire','crossbow_reload','wand_cast','staff_rest','staff_carry','staff_cast','throw_star']){
  const frames=Object.entries(arms).filter(([key])=>key.startsWith(clip+'/'))
  assert.ok(frames.length,clip)
  for(const [key,frame] of frames){
   for(const side of ['near','far'])for(const joint of ['shoulder','elbow','wrist','hand']){
    assert.equal(frame[side][joint].length,2,key)
    assert.ok(frame[side][joint].every(Number.isFinite),key)
   }
  }
 }
})

test('greaves are cropped to segment length without scaling the source pixels',()=>{
 assert.equal(segmentRows([50,60],[50,73],4,19,1),18)
 assert.equal(segmentRows([50,73],[55,79],2,17,1),11)
 assert.equal(segmentRows([50,73],[50,98],2,17,1),17)
})

test('coverage spans remain inside their native scanline and include approved movement and action regions',()=>{
 for(const [key,pose] of Object.entries(coverage)){
  for(const spans of [pose.head??[],pose.feet??[]]){
   for(let i=0;i<spans.length;i+=2){
    const start=spans[i],length=spans[i+1]
    assert.ok(start>=0&&start<10000&&length>0&&start%100+length<=100,key)
    if(i>0)assert.ok(start>=spans[i-2]+spans[i-1],key)
   }
  }
 }
 for(const [gait,clip] of Object.entries(approved.clips))clip.frames.forEach((_,i)=>{
  assert.ok(coverage[gait+'/'+i].head.length)
  assert.ok(coverage[gait+'/'+i].feet.length)
 })
 for(const clip of ['core_idle','core_walk','core_run','core_jump_air','roll'])assert.ok(coverage[clip+'/0'].feet.length)
})

test('Great Axe attack and recovery project armor and body through the same stance segments',()=>{
 const poses=['mc_ga_reverse','mc_ga_chop','mc_ga_return_full'].flatMap(key=>manual.clips[key].frames)
 assert.ok(poses.some(p=>p.stance))
 for(const pose of poses)for(const point of [[35,87],[65,87],[52,22]]){
  const row=bodyRow(point[1],39,pose.lean,pose.dip??0,pose.stance)
  const [x,y]=projectBody(point,39,pose.lean,pose.dip??0,pose.stance)
  assert.equal(y,row.landing)
  assert.equal(x,row.split?point[0]+(point[0]<row.split?row.rear:row.front):Math.round(row.x+point[0]*row.width/100))
 }
})
