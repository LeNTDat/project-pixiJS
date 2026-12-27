import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {catalog,starter,equipment,restore,transfer,slots,bagSize} from '../src/pixi/inventory.ts'
import {materials} from '../src/pixi/equipmentData.ts'
import {draft,grant} from '../src/pixi/lab.ts'
import {armorPose,armorWave,bootFitting,limbFit,segmentAngle} from '../src/pixi/armorLocomotion.ts'
import locomotion from '../src/assets/characters/locomotion-v2/animations.json' with {type:'json'}
import royal from '../src/assets/sets/royal.json' with {type:'json'}

const atlas=JSON.parse(readFileSync('src/assets/armor/cells.json'))
const owners=['Head','Chest','Hands','Legs','Feet']
test('every armor cell fits its texture, including hybrid set owners',()=>{
 for(const [id,cells] of Object.entries(atlas)){
  const png=readFileSync('src/assets/armor/'+id+'.png')
  for(const [key,[x,y,w,h,px,py]] of Object.entries(cells)){
   if(/Boot-|Leg-|shoe|tuck/.test(key))assert(h-py<=95,id+key+' crosses ground')
   if(/Boot-(idle|walk[0-4]|run[0-2])/.test(key))assert.equal(h-py,95,id+key)
   assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=png.readUInt32BE(16)&&y+h<=png.readUInt32BE(20)&&Number.isInteger(px+py),id+key)
  }
  for(const slot of owners){
   if(+id<20&&!catalog['set'+id+'_'+slot])continue
   for(const key of {Head:['helm','rolled7'],Chest:['shoulder','torso','belt','upper','farUpper','sleeve','farSleeve'],Hands:['glove','farGlove'],Legs:['nearLeg-idle0','farLeg-run7','tuck7'],Feet:['nearBoot-idle0','farBoot-walk7','shoe7']}[slot])assert(cells[key],id+key)
  }
 }
})
test('material follows each slot through restore and removal across all legal grades',()=>{
 for(const [material,{grades}] of Object.entries(materials))for(const grade of grades){
  let inv={...starter(),level:40}
  for(const slot of owners){
   assert(existsSync('src/assets/inventory/item-'+material.toLowerCase()+'-'+slot+'.png'))
   inv=grant(inv,draft(slot,{material,grade,rarity:'LEGENDARY'}),true)
  }
  const loaded=restore(JSON.parse(JSON.stringify(inv)))
  for(const slot of owners){
   assert.equal(equipment(loaded).armor[slot],material)
   assert.equal(equipment(loaded).layers[slot],slot)
   const without=transfer(loaded,bagSize+slots.indexOf(slot),7)
   assert.equal(equipment(without).layers[slot],undefined)
  }
 }
})
test('Set visuals override material in mixed suits',()=>{
 let v={...starter(),level:40}
 for(const key of ['Head','set14_Chest','set12_Hands','set15_Legs','Feet'])v=grant(v,draft(key,{material:'Mithril',grade:'A'}),true)
 const k=equipment(v)
 assert.deepEqual(k.armor,{Head:'Mithril',Feet:'Mithril'})
 assert.equal(k.layers.Chest,'set14_Chest')
})

test('all registered armor uses existing named cells and valid articulated fittings',()=>{
 const required={Head:['helm'],Chest:['torso','belt','shoulder','upper','farUpper','sleeve','farSleeve'],
   Hands:['glove','farGlove'],Legs:['farLeg-idle0','nearLeg-idle0'],Feet:['farBoot-idle0','nearBoot-idle0']}
 const ids=new Set(Object.values(catalog).filter(d=>d.setId&&owners.includes(d.slot)).map(d=>d.setId))
 assert.deepEqual([...ids].sort((a,b)=>a-b),[1,2,3,4,5,11,12,13,14,15])
 for(const id of [...ids,21,22,23,24,25,26]){
  const cell=key=>id<=2?royal[id+'_'+key]:atlas[id]?.[key]
  for(const slot of owners){
   if(id<20&&!catalog['set'+id+'_'+slot])continue
   for(const key of required[slot])assert.ok(cell(key),id+' '+key)
  }
  for(const side of ['far','near']){
   const fit=limbFit(id,side)
   if(cell(side+'Leg-idle0')){
    const [, ,width,height]=cell(side+'Leg-idle0')
    assert.ok(fit.split>2&&fit.split+2<height)
    assert.ok(fit.shinRows>=8&&fit.split-2+fit.shinRows<=height)
    for(const pivot of [fit.thigh,fit.shin])assert.ok(pivot[0]>=0&&pivot[0]<width)
   }
   if(cell(side+'Boot-idle0'))assert.ok(fit.contour.length>0)
  }
 }
})

test('approved armor anchors cover every gait frame and protect the ground plane',()=>{
 for(const [gait,source] of Object.entries(locomotion.clips)){
  source.frames.forEach((markers,i)=>{
   const pose=armorPose(gait,i)
   assert.ok(Math.abs(armorWave(gait,i))<=2)
   for(const side of ['far','near']){
    const limb=pose[side]
    assert.ok(Number.isFinite(segmentAngle(pose.hip,limb.knee)))
    assert.ok(Number.isFinite(segmentAngle(limb.knee,limb.foot)))
    assert.ok(limb.sole<=locomotion.anchor[1])
    if(markers.airborne)assert.ok(limb.sole<locomotion.anchor[1])
    if(markers.support===(side==='near'?'left':'right'))assert.equal(limb.sole,locomotion.anchor[1])
    for(const id of [1,2,3,4,5,11,13,21,22,23,24,25,26]){
     const {contour}=limbFit(id,side)
     const result=bootFitting(limb.foot,limb.sole,contour)
     const bottom=Math.max(...contour.map(([x,y])=>result.y+x*Math.sin(result.angle)+y*Math.cos(result.angle)))
     assert.ok(bottom<=limb.sole-1+1e-8&&bottom>limb.sole-2)
    }
   }
  })
  assert.equal(armorPose(gait,source.frames.length),undefined)
 }
})
