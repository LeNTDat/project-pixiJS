import test from 'node:test'
import assert from 'node:assert/strict'
import {library,draft,grant} from '../src/pixi/lab.ts'
import {catalog,starter,instance,mainSlot,bagSize} from '../src/pixi/inventory.ts'

test('library discovers new categories and separates fixed sets from Legendary rolls',()=>{
  assert.deepEqual(library().map(([id])=>id),Object.keys(catalog))
  const sets=library('','','','SET')
  assert.ok(sets.length&&sets.every(([,d])=>d.setId))
  assert.equal(library('','','','LEGENDARY').length+sets.length,library().length)
  catalog.testFuture={name:'Moon charm',category:'charm',slot:'Ring'}
  try {
    assert.deepEqual(library('CHARM moon','charm','Ring').map(([id])=>id),['testFuture'])
  } finally {delete catalog.testFuture}
})

test('lab grant preserves the inspected roll with independent IDs and data',()=>{
  const item=draft('bow',{rarity:'LEGENDARY'},{id:'LT28',state:'SEALED',progress:0})
  const bag=grant(starter(),item)
  const next=grant(bag,item,true)
  const equipped=instance(next,mainSlot)
  assert.equal(equipped.trait.state,'SEALED')
  assert.deepEqual({...equipped,id:item.id},item)
  assert.notEqual(equipped.id,bag.items.at(-1).id)
  assert.notEqual(equipped.properties,item.properties)
})

test('failed equip and full backpack leave the inventory unchanged',()=>{
  const inv=starter(),before=structuredClone(inv)
  assert.throws(()=>grant(inv,draft('bow',{material:'Steel',grade:'B'}),true))
  assert.throws(()=>grant(inv,draft('arrow_quiver',{}),true))
  assert.deepEqual(inv,before)
  inv.positions.fill('occupied',0,bagSize)
  assert.throws(()=>grant(inv,draft('bow',{})))
})
