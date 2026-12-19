import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {catalog,starter,equipment,restore,transfer,slots,bagSize} from '../src/pixi/inventory.ts'
import {materials} from '../src/pixi/equipmentData.ts'
import {draft,grant} from '../src/pixi/lab.ts'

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
