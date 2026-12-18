import { profiles, guards, type Weapon } from './arsenal.ts'
import type { Equipment } from './combat'
import type { Stats } from './rules'

export const bagSize = 16
export const slots = ['Head','Chest','Legs','Feet','Hands','Ring 1','Ring 2','Necklace','Seal','Main hand','Off-hand'] as const
type Slot = typeof slots[number]
export const mainSlot = bagSize + slots.indexOf('Main hand')
export const offSlot = bagSize + slots.indexOf('Off-hand')
export type ItemDefinition = {
  name:string, slot:Slot | 'Ring', weight:number, twoHanded?:boolean,
  group?:string, criticalChance?:number, criticalDamage?:number
}
export type ItemInstance = { id:string, definition:string }
export const catalog: Record<string,ItemDefinition> = {}
for (const [id,w] of Object.entries(profiles)) {
  if (id!=='fist') catalog[id]={...w,slot:'Main hand'}
}
for (const [id,g] of Object.entries(guards)) catalog[id]={...g,group:'Off-hand',slot:'Off-hand'}

export function addItem(inv:Inventory,definition:string):Inventory|string {
  if(!Object.hasOwn(catalog,definition))return 'Unknown item'
  const index=inv.positions.slice(0,bagSize).indexOf(null)
  if(index<0)return fullMessage
  const positions=inv.positions.slice()
  const id=crypto.randomUUID()
  positions[index]=id
  return {...inv,positions,items:[...inv.items,{id,definition}]}
}
export type Inventory = {
  items:ItemInstance[], positions:(string|null)[], motion:Equipment['motion'], heavy:Equipment['heavy']
}
export function instance(inv:Inventory,index:number) {
  return inv.items.find(item=>item.id===inv.positions[index])
}
export function definition(inv:Inventory,index:number) {
  const item=instance(inv,index)
  return item ? catalog[item.definition] : undefined
}
export function lockedOff(inv:Inventory) { return !!definition(inv,mainSlot)?.twoHanded }
export function fits(item:ItemDefinition,index:number) {
  if (index<bagSize) return index>=0
  const slot=slots[index-bagSize]
  return item.slot==='Ring' ? slot==='Ring 1'||slot==='Ring 2' : item.slot===slot
}
export const fullMessage='Inventory full'
export function transfer(inv:Inventory,from:number,to:number):Inventory|string {
  if (![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<inv.positions.length) || from===to) return 'Invalid destination'
  if ((from===offSlot||to===offSlot) && lockedOff(inv)) return 'Off-hand reserved'
  const item=definition(inv,from), other=definition(inv,to)
  if (!item || !fits(item,to) || (other && !fits(other,from))) return 'Incompatible slot'
  // Work on a copy. The source cell may now be free for a displaced off-hand.
  const positions=inv.positions.slice()
  positions[to]=inv.positions[from]
  positions[from]=inv.positions[to]
  const next={...inv,positions}
  if (lockedOff(next) && positions[offSlot]) {
    const free=positions.slice(0,bagSize).indexOf(null)
    if (free<0) return fullMessage
    positions[free]=positions[offSlot]
    positions[offSlot]=null
  }
  return next
}
function variants(data:Partial<Inventory>) {
  return {motion:data.motion==='smash'||data.motion==='swing'?data.motion:'slash',
    heavy:data.heavy==='heavy_smash'?'heavy_smash':'heavy'} as const
}
export function starter(old:Partial<Equipment>={}) {
  const items=['melee_1h','melee_2h','bow','crossbow','wand','staff','shield','spellbook'].map(definition=>({id:'starter-'+definition,definition}))
  const inv:Inventory={items,positions:Array(bagSize+slots.length).fill(null),...variants(old)}
  const main=old.enabled===false ? null : old.main ?? 'melee_1h'
  for (const item of items) {
    const target=item.definition===main ? mainSlot : item.definition===old.off && !lockedOff(inv) ? offSlot : inv.positions.indexOf(null)
    inv.positions[target]=item.id
  }
  return inv
}
export function restore(data:unknown):Inventory {
  if (!data || typeof data!=='object') return starter()
  const saved=data as Partial<Inventory>
  if (!Array.isArray(saved.items) || !Array.isArray(saved.positions)) return starter(data)
  const items:ItemInstance[]=[]
  const positions=Array(bagSize+slots.length).fill(null)
  const inv={items,positions,...variants(saved)}
  const unused=new Set<string>()
  for (const item of saved.items) {
    if (!item || typeof item.id!=='string' || !item.id || unused.has(item.id) ||
        typeof item.definition!=='string' || !Object.hasOwn(catalog,item.definition)) continue
    unused.add(item.id)
    items.push({id:item.id,definition:item.definition})
  }
  if (!items.length) return starter()
  for (let i=0;i<positions.length;i++) {
    const id=saved.positions[i]
    if (!id || !unused.has(id) || (i===offSlot && lockedOff(inv))) continue
    const item=items.find(it=>it.id===id)!
    if (fits(catalog[item.definition],i)) { positions[i]=id; unused.delete(id) }
  }
  for (const id of unused) {
    const item=items.find(it=>it.id===id)!
    const i=positions.findIndex((value,i)=>!value && fits(catalog[item.definition],i) &&
      !(i===offSlot && lockedOff(inv)) && !(i===mainSlot && positions[offSlot] && catalog[item.definition].twoHanded))
    if (i<0) throw Error('Invalid inventory capacity')
    positions[i]=id
  }
  return inv
}
// Stable identity for controller input buffering and the portrait cache.
const cache=new WeakMap<Inventory,Equipment>()
export function equipment(inv:Inventory):Equipment {
  const previous=cache.get(inv)
  if(previous)return previous
  const main=instance(inv,mainSlot)?.definition as Weapon|undefined
  const off=instance(inv,offSlot)?.definition as Equipment['off']|undefined
  const kit:Equipment={enabled:true,main:main??'fist',off:off??'none',...variants(inv)}
  cache.set(inv,kit)
  return kit
}
export function bonuses(inv:Inventory) {
  let criticalChance=0, criticalDamage=0
  for(let i=bagSize;i<inv.positions.length;i++){
    const item=definition(inv,i)
    criticalChance+=item?.criticalChance??0
    criticalDamage+=item?.criticalDamage??0
  }
  const kit=equipment(inv)
  const guard=kit.off==='none'?undefined:guards[kit.off]
  if(kit.main==='fist') criticalChance+=profiles.fist.criticalChance
  return {criticalChance,criticalDamage,guard,weapon:kit.main}
}
export function weights(inv:Inventory,stats:Stats) {
  let bag=0,equipped=0
  inv.positions.forEach((id,i)=>{
    if(!id)return
    const weight=definition(inv,i)!.weight
    if(i<bagSize)bag+=weight
    else equipped+=weight
  })
  const total=bag+equipped, capacity=stats.carryWeight, ratio=total/capacity
  return {bag,equipped,total,capacity,ratio,category:ratio<=.5?'Light':ratio<=.8?'Normal':ratio<=1?'Heavy':'Overweight'}
}
