import test from 'node:test'
import assert from 'node:assert/strict'
import rig from '../src/assets/manual-combo/rig.json' with {type:'json'}
import standard from '../src/assets/standard/rig.json' with {type:'json'}

test('Hammer and Axe share fixed-size atlas cells and rigid hand sockets through every frame',()=>{
 for(const [name,weapon] of [['gh','great_hammer'],['ga','great_axe']]){
  assert.deepEqual([standard.rows[weapon].w,standard.rows[weapon].h],[92,48])
  for(const [key,{frames}] of Object.entries(rig.clips)){
   if(!key.startsWith('mc_'+name))continue
   for(const [index,p] of frames.entries()){
    assert.equal(p.depth,1,key)
    if(/_drag|_air/.test(key))continue
    const distance=Math.hypot(p.main[0]-p.off[0],p.main[1]-p.off[1])
    // The first/last carry frame holds a two-handed weapon in one hand.
    const carry=key.startsWith('mc_gh')&&p.angle===170
    const axeFree=name==='ga'&&(key.endsWith('_carry')||key.includes('_return')||key.endsWith('_chop')&&index>0||key.endsWith('_slash')&&index<2)
    if(!carry&&!axeFree)assert(Math.abs(distance-11)<1,key)
   }
  }
 }
})

test('Axe winds to 60, 120 and 180 degrees and stages the full arc from a rear ground plant',()=>{
 const attacks=['mc_ga_slash','mc_ga_reverse','mc_ga_chop']
 const frames=attacks.map(key=>rig.clips[key].frames)
 const impact=frames.map(clip=>clip.findIndex(p=>p.event==='hit_start'))
 const angles=[-60,-120,-205]
 const swing=frames.map((clip,i)=>{
  assert.equal(clip.filter(p=>p.ground).length,1)
  assert(!clip.some(p=>p.event==='hop'))
  const start=clip.findIndex(p=>p.angle===angles[i])
  assert(start>=0&&start<impact[i])
  assert(clip[impact[i]].ground)
  return clip.slice(start+1,impact[i]).reduce((sum,p)=>sum+p.ms,0)
 })
 assert(230/swing[2]>85/swing[0]&&230/swing[2]>145/swing[1])
 const oneHand=frames[2].slice(1)
 assert(oneHand.every(p=>Math.hypot(p.off[0]-p.main[0],p.off[1]-p.main[1])>=14))
 const rear=frames[2].find(p=>p.angle===-205)
 assert(rear.planted&&!rear.ground&&!rear.event)
 assert(rear.ms>=130)
})

import {portraitFrame,portraitRect} from '../src/pixi/characterSize.ts'
test('hammer preview has room for the dragging head at the approved portrait scale',()=>{
 const normal=portraitRect(),hammer=portraitRect(66)
 assert.deepEqual(hammer.slice(1),normal.slice(1))
 assert.equal(hammer[0]-normal[0],20)
 const project=x=>hammer[0]+(x-portraitFrame.x)*portraitFrame.scale
 assert(project(-28)>=0)
 assert(project(65)<100)
})

