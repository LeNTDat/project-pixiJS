
import test from 'node:test'
import assert from 'node:assert/strict'
import {attributeRequirements} from '../src/pixi/itemRequirements.ts'
import {attributes} from '../src/pixi/rules.ts'
import {derivePlayer} from '../src/pixi/playerResources.ts'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {addItem,bonuses,bagSize,instance,mainSlot,offSlot,qualifyInventory,restore,starter,transfer,usable} from '../src/pixi/inventory.ts'
test('Player HP reference values and change without a refill',()=>{
 for(const [level,hp,mp,energy] of [[1,100,50,100],[10,145,68,118],[20,195,88,138],[30,245,108,158],[40,295,128,178]]){
  const stats=derivePlayer(attributes,level)
  assert.equal(stats.maxHealth,hp);assert.equal(stats.maxMana,mp)
  const arena=new Encounter(trainingDefaults,()=>{})
  arena.vitals.health=63
  arena.setBonuses(bonuses(starter()),level)
  assert.equal(arena.vitals.health,63)
  assert.equal(arena.stamina.settings.stMax,energy)
 }
 assert.equal(derivePlayer({...attributes,CON:12},40).maxHealth,305)
})
test('Great Sword needs both natural requirements, with material scaling only on STR',()=>{
 assert.deepEqual(attributeRequirements('melee_2h','Iron'),[['STR',16],['DEX',10]])
 assert.deepEqual(attributeRequirements('melee_2h','Steel'),[['STR',18],['DEX',10]])
 assert.deepEqual(attributeRequirements('arrow_quiver','Adamantite'),[])
 const inv=qualifyInventory(starter(),attributes)
 const at=inv.positions.indexOf('starter-melee_2h')
 assert.match(transfer(inv,at,mainSlot),/16 STR/)
 const withDexGap=qualifyInventory(inv,{...attributes,STR:16,DEX:9})
 assert.match(transfer(withDexGap,at,mainSlot),/10 DEX/)
 const eligible=qualifyInventory(inv,{...attributes,STR:16})
 const equipped=transfer(eligible,at,mainSlot)
 assert.equal(instance(equipped,mainSlot).definition,'melee_2h')
 const candidate=instance(inv,at)
 candidate.properties=[{id:'STR',value:99}]
 assert.match(transfer(inv,at,mainSlot),/16 STR/)
})
test('invalid old item moves only if there is room and survives full-bag migration',()=>{
 let old=starter()
 old=transfer(old,old.positions.indexOf('starter-melee_2h'),mainSlot)
 while(old.positions.slice(0,bagSize).includes(null))old=addItem(old,'Ring')
 const id=instance(old,mainSlot).id
 const migrated=qualifyInventory(restore(JSON.parse(JSON.stringify(old))),attributes)
 assert.equal(instance(migrated,mainSlot).id,id)
 assert.equal(usable(migrated,instance(migrated,mainSlot)),false)
 assert(!bonuses(migrated).worn.some(it=>it.id===id))
 const slots=migrated.positions.slice(),vacancy=3;slots[vacancy]=null
 const updated=qualifyInventory({...migrated,positions:slots},attributes)
 assert.equal(instance(updated,vacancy).id,id)
 assert.equal(instance(updated,mainSlot),undefined)
 assert.equal(usable(old,instance(old,mainSlot)),true)
})

