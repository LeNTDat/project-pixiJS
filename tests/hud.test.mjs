import test from 'node:test'
import assert from 'node:assert/strict'
import {CombatFocus,enemyHud} from '../src/pixi/target.ts'
import {catalog,comparisonSlots,starter,offSlot,mainSlot,slots,bagSize} from '../src/pixi/inventory.ts'

test('target follows last attack, refreshes on repeat and hides on timeout or death',()=>{
 const f=new CombatFocus()
 f.attack('first')
 f.tick(4700,true)
 f.attack('second')
 assert.equal(f.tick(1000,true),'second')
 f.attack('second')
 assert.equal(f.tick(enemyHud.timeoutMs-1,true),'second')
 assert.equal(f.tick(1,true),null)
 f.attack('first')
 assert.equal(f.tick(0,false),null)
})
test('comparison slots include both rings, armor and empty sockets but exclude incompatible slots',()=>{
 const inv=starter()
 const item=inv.items.find(v=>v.id===inv.positions[0])
 assert.deepEqual(comparisonSlots(inv,0),[mainSlot])
 for(const slot of ['Head','Necklace','Chest','Ring','Off-hand']){
   catalog.fixture={slot,name:'Test',weight:1}
   item.definition='fixture'
   const expected=slot==='Ring'?['Ring 1','Ring 2']:[slot]
   assert.deepEqual(comparisonSlots(inv,0).map(i=>slots[i-bagSize]),expected)
 }
 inv.items.find(v=>v.id===inv.positions[mainSlot]).definition='melee_2h'
 assert.equal(inv.positions[offSlot],null)
 assert.deepEqual(comparisonSlots(inv,0),[])
 delete catalog.fixture
})
