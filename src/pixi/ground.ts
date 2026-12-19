import {mainSlot,offSlot,definition,bagSize,instance,type Inventory,type ItemInstance} from './inventory.ts'
export const lifetimeMs=10000
export function groundVisible(age:number){
  return age<lifetimeMs-2000||Math.floor(age/125)%2===0
}
export type Origin='player_drop'|'enemy_loot'|'world_spawn'
export type Ground={origin:Origin,item:ItemInstance,x:number,age:number}
type World={inventory:Inventory,ground:Ground[]}
export function drop({inventory,ground}:World,index:number,id:string,x:number){
  const item=instance(inventory,index)
  if(!item||item.id!==id||ground.some(g=>g.item.id===id))return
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
export function pickup({inventory,ground}:World,x:number,y:number,range=50){
  const slot=inventory.positions.slice(0,bagSize).indexOf(null)
  const found=ground.filter(g=>(g.origin!=='player_drop'||g.age<lifetimeMs)&&Math.hypot(g.x-x,y)<=range)
    .sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]
  if(!found||slot<0||inventory.items.some(v=>v.id===found.item.id))return
  const positions=inventory.positions.slice()
  positions[slot]=found.item.id
  return {inventory:{...inventory,positions,items:[...inventory.items,found.item]},ground:ground.filter(g=>g!==found)}
}
export function tickGround(ground:Ground[],ms:number){
  // Ignore floating-point residue when summing fractional frame deltas.
  return ground.map(g=>({...g,age:g.origin==='player_drop'?g.age+ms:Math.min(320,g.age+ms)})).filter(g=>g.origin!=='player_drop'||lifetimeMs-g.age>1e-8)
}
