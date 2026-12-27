import {mainSlot,offSlot,definition,bagSize,instance,type Inventory,type ItemInstance} from './inventory.ts'
import {addMaterials,restoreTreasure,type MaterialId} from './treasure.ts'
export const lifetimeMs=10000
export const enemyLifetimeMs=300000
export type Origin='player_drop'|'enemy_loot'|'world_spawn'
type Position={origin:Origin;x:number;age:number}
export type EquipmentGround=Position&{item:ItemInstance;kind?:'equipment'}
export type RewardGround=Position&({kind:'material';id:string;material:MaterialId;quantity:number}|{kind:'currency';id:string;copper:number})
export type Ground=EquipmentGround|RewardGround
export function groundId(value:Ground){return 'item' in value?value.item.id:value.id}
export function groundLifetime(value:Ground){
 if(value.origin==='player_drop')return lifetimeMs
 if(value.origin==='world_spawn')return Infinity
 return 'item' in value&&(value.item.rarity==='LEGENDARY'||value.item.rarity==='SET')?Infinity:enemyLifetimeMs
}
export function groundVisible(age:number,lifetime=lifetimeMs){
 return age<lifetime-2000||Math.floor(age/125)%2===0
}
type World={inventory:Inventory;ground:Ground[]}
export function drop({inventory,ground}:World,index:number,id:string,x:number){
 const item=instance(inventory,index)
 if(!item||item.id!==id||ground.some(g=>groundId(g)===id))return
 const positions=inventory.positions.slice()
 positions[index]=null
 if(index===mainSlot&&definition(inventory,offSlot)?.quiverFor){
  const free=positions.slice(0,bagSize).indexOf(null)
  if(free<0)return
  positions[free]=positions[offSlot]
  positions[offSlot]=null
 }
 return {inventory:{...inventory,positions,items:inventory.items.filter(v=>v!==item)},ground:[...ground,{item,x,age:0,origin:'player_drop' as const}]}
}
export function pickup({inventory,ground}:World,x:number,y:number,range=50,onlyCurrency=false){
 const nearby=ground.filter(g=>(!onlyCurrency||g.kind==='currency')&&g.age<groundLifetime(g)&&Math.hypot(g.x-x,y)<=range)
   .sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))
 for(const found of nearby){
  if('item' in found){
   const slot=inventory.positions.slice(0,bagSize).indexOf(null)
   if(slot<0||inventory.items.some(v=>v.id===found.item.id))continue
   const positions=inventory.positions.slice()
   positions[slot]=found.item.id
   return {inventory:{...inventory,positions,items:[...inventory.items,found.item]},ground:ground.filter(g=>g!==found)}
  }
  const treasure=restoreTreasure(inventory.treasure)
  if(found.kind==='currency'){
   if(!Number.isSafeInteger(treasure.copper+found.copper))continue
   treasure.copper+=found.copper
   return {inventory:{...inventory,treasure},ground:ground.filter(g=>g!==found)}
  }
  const {items,left}=addMaterials(treasure.materials,found.material,found.quantity)
  if(left===found.quantity)continue
  return {inventory:{...inventory,treasure:{...treasure,materials:items}},ground:ground.flatMap(g=>g!==found?[g]:left?[{...found,quantity:left}]:[])}
 }
}
export function tickGround(ground:Ground[],ms:number){
 return ground.map(g=>({...g,age:Math.min(groundLifetime(g),g.age+ms)})).filter(g=>g.age<groundLifetime(g)-1e-8)
}
