import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import base from '../src/assets/enemies/clips.json' with {type:'json'}
import kits from '../src/assets/enemies/skillKits.json' with {type:'json'}
import variants from '../src/assets/enemies/equipmentKits.json' with {type:'json'}
import body from '../src/assets/enemy-modular/clips.json' with {type:'json'}
import skills from '../src/assets/enemies/skills.json' with {type:'json'}
import skillBodies from '../src/assets/enemy-modular/skills.json' with {type:'json'}
import dodges from '../src/assets/enemies/dodge.json' with {type:'json'}

test('modular humanoid atlases match every existing basic frame and have valid packed body and grip bands',()=>{
 for(const [key,rig] of Object.entries({...base,...kits,...variants})){
  if(!/^(goblin|orc)-/.test(key))continue
  const modular=body[key]
  assert.ok(modular,key)
  assert.deepEqual(modular.anchor,rig.anchor,key)
  for(const [action,clip] of Object.entries(rig.states)){
   assert.equal(modular.states[action].ms.length,clip.ms.length,key+'/'+action)
   assert.equal(modular.states[action].poses.length,clip.ms.length,key+'/'+action)
  }
 }
 for(const [key,rig] of Object.entries({...body,...skillBodies})){
  for(const clip of Object.values(rig.states)){
   assert.ok(clip.poses.every(p=>p.skeleton?.head&&p.skeleton?.main&&p.skeleton?.off),key)
   for(const sheet of clip.sheets){
    const png=readFileSync(new URL('../src/assets/enemy-modular/'+key+'-'+sheet.file,import.meta.url))
    const [x,y,w,h]=sheet.trim
    assert.ok(x>=0&&y>=0&&x+w<=rig.width&&y+h<=rig.height,key)
    assert.equal(png.readUInt32BE(16),w*sheet.count,key)
    assert.equal(png.readUInt32BE(20),h*2,key)
   }
  }
 }
})
test('all registered humanoid skill and dodge frames have a matching modular pose',()=>{
 const weaponKit={melee_1h:'sword',melee_2h:'greatsword',great_axe:'heavy',great_hammer:'smash',dual_dagger:'dual',staff_1h:'staff1'}
 for(const skill of skills){
  for(const [species,clip] of Object.entries(skill.clips)){
   const adjusted=skillBodies['skill-'+species+'-'+skill.id]
   const basic=body[species+'-'+(weaponKit[skill.weapon]??skill.weapon)]
   const recipe=adjusted?Object.values(adjusted.states)[0]:Object.entries(basic.states).find(([k])=>k.startsWith('attack_')||k==='ground_smash')[1]
   assert.equal(recipe.poses.length,clip.ms.length,skill.id+'/'+species)
  }
 }
 for(const [key,dodge] of Object.entries(dodges)){
  assert.equal(skillBodies['dodge-'+key].states[key].poses.length,dodge.ms.length,key)
 }
})

test('basic heavy weapon pose mounts retain one scale and agree with the authored grip',()=>{
 for(const species of ['goblin','orc'])for(const [kit,weapon] of [['heavy','great_axe'],['smash','great_hammer'],['greatsword','melee_2h']]){
  const states=body[species+'-'+kit].states
  const clip=states.attack_heavy??states.ground_smash
  const scales=new Set()
  for(const pose of clip.poses){
   const mount=pose.mounts.find(m=>m.asset===weapon)
   assert.ok(mount,species+'/'+kit)
   assert.deepEqual(mount.grip,pose.skeleton.main)
   scales.add(mount.scale)
  }
  assert.equal(scales.size,1,species+'/'+kit)
 }
})