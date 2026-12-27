import test from 'node:test'
import assert from 'node:assert/strict'
import {canSplitAction,groundedGait} from '../src/pixi/locomotionTransition.ts'
import {createLocomotionPlayback} from '../src/pixi/locomotionFrames.ts'
import approved from '../src/assets/characters/locomotion-v2/animations.json' with {type:'json'}

test('only authored split actions on a live ground gait can use the approved lower layer',()=>{
 for(const clip of ['sword_finish','bow_aim','crossbow_reload','wand_cast','staff_cast','throw_star']){
  assert.equal(canSplitAction(clip,true),true)
  assert.equal(canSplitAction(clip,false),false)
 }
 for(const clip of ['mc_ga_chop','mc_gh_return_ground','gs_slash','knife_off'])assert.equal(canSplitAction(clip,true),false)
 for(const clip of ['idle','jump_start','jump_air','jump_land','roll'])assert.equal(groundedGait(clip,true,false),undefined)
 assert.equal(groundedGait('run',true,true),undefined)
 assert.equal(groundedGait('walk',false,false),undefined)
 assert.equal(groundedGait('run',true,false),'run')
})

test('resuming after an interruption samples the saved frame without spending movement twice',()=>{
 const gait=createLocomotionPlayback(approved.clips)
 const sample=gait.step('run',-19,170)
 assert.deepEqual(gait.step('run',0,0),sample)
 assert.notEqual(gait.step('run',10,100).index,sample.index)
 gait.reset()
 assert.equal(gait.step('run',0,0).index,0)
})
