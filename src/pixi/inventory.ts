import {broken,category,createInstance,eligible,migrate,scaleBase,type ItemInstance,type Options,type Category,type ItemType,type Modifiers} from './equipmentData.ts'
export type {ItemInstance} from './equipmentData.ts'
import {elements} from './elements.ts'
import type {ElementId} from './elements.ts'
import { profiles, guards, type Weapon } from './arsenal.ts'
import type { Equipment } from './combat'
import type { Stats } from './rules'

export const characterLevel=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)?Math.max(1,Math.min(40,Math.floor(n))):1
export const bagSize = 16
export const slots = ['Head','Chest','Legs','Feet','Hands','Ring 1','Ring 2','Necklace','Seal','Main hand','Off-hand'] as const
type Slot = typeof slots[number]
export const mainSlot = bagSize + slots.indexOf('Main hand')
export const offSlot = bagSize + slots.indexOf('Off-hand')
export type ItemDefinition = {
  category?:Category,type?:ItemType,armor?:number,requiredLevel?:number,allowedProperties?:string[],quiverFor?:Weapon,
  rarityColor?:string, name:string, slot:Slot | 'Ring', weight:number, twoHanded?:boolean,
  resistances?:Partial<Record<ElementId,number>>,
  group?:string, criticalChance?:number, criticalDamage?:number
}

export const catalog: Record<string,ItemDefinition> = {}
for (const [id,w] of Object.entries(profiles)) {
  if (id!=='fist') catalog[id]={...w,slot:'Main hand',category:'weapon',type:w.cost?'magic':w.speed?'ranged':'melee'}
}
for (const [id,g] of Object.entries(guards)) catalog[id]={...g,group:'Off-hand',slot:'Off-hand',category:'guard',type:'guard'}

for(const [key,name,quiverFor,weight] of [['arrow_quiver','Arrow Quiver','bow',1],['bolt_quiver','Bolt Quiver','crossbow',1.5]] as const)
  catalog[key]={name,weight,quiverFor,slot:'Off-hand',category:'quiver',type:'quiver',group:'Quiver'}
export function compatibleOff(main:string|undefined,off:ItemDefinition){
  return off.quiverFor?off.quiverFor===main:!main||!catalog[main]?.twoHanded
}
export function reservedOff(inv:Inventory){
  const key=instance(inv,mainSlot)?.definition
  return lockedOff(inv)&&!Object.values(catalog).some(d=>d.quiverFor===key)
}
export function addItem(inv:Inventory,definition:string,options:Options={}):Inventory|string {
  if(!Object.hasOwn(catalog,definition))return 'Unknown item'
  const index=inv.positions.slice(0,bagSize).indexOf(null)
  if(index<0)return fullMessage
  const positions=inv.positions.slice()
  const id=crypto.randomUUID()
  positions[index]=id
  try{
    const item=createInstance(id,definition,catalog[definition],options)
    return {...inv,positions,items:[...inv.items,item]}
  }catch(err){return (err as Error).message}
}
export type Inventory = {
  level:number,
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

  for(const [source,dest] of [[from,to],[to,from]]){
    const moving=instance(inv,source)
    if(dest>=bagSize&&moving&&(moving.requiredLevel??1)>inv.level)return 'Requires level '+moving.requiredLevel
  }
  const item=definition(inv,from), other=definition(inv,to)
  if (!item || !fits(item,to) || (other && !fits(other,from))) return 'Incompatible slot'
  // Work on a copy. The source cell may now be free for a displaced off-hand.
  const positions=inv.positions.slice()
  positions[to]=inv.positions[from]
  positions[from]=inv.positions[to]
  const next={...inv,positions}
  if (positions[offSlot]&&!compatibleOff(instance(next,mainSlot)?.definition,definition(next,offSlot)!)) {
    if(from===offSlot||to===offSlot)return 'Off-hand reserved'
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
  const items=['melee_1h','melee_2h','bow','crossbow','wand','staff','shield','spellbook'].map(key=>createInstance('starter-'+key,key,catalog[key]))
  const inv:Inventory={level:1,items,positions:Array(bagSize+slots.length).fill(null),...variants(old)}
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
  const inv={level:characterLevel(saved.level),items,positions,...variants(saved)}
  const unused=new Set<string>()
  for (const item of saved.items) {
    if (!item || typeof item.id!=='string' || !item.id || unused.has(item.id) ||
        typeof item.definition!=='string' || !Object.hasOwn(catalog,item.definition)) continue
    unused.add(item.id)
    items.push(migrate(item,catalog[item.definition]))
  }
  if (!items.length && saved.items.length) return starter()
  for (let i=0;i<positions.length;i++) {
    const id=saved.positions[i]
    if (!id || !unused.has(id)) continue
    const item=items.find(it=>it.id===id)!
    if (fits(catalog[item.definition],i)&&(i!==offSlot||compatibleOff(instance(inv,mainSlot)?.definition,catalog[item.definition]))) { positions[i]=id; unused.delete(id) }
  }
  for (const id of unused) {
    const item=items.find(it=>it.id===id)!
    const i=positions.findIndex((value,i)=>!value && fits(catalog[item.definition],i) &&
      (i!==offSlot||compatibleOff(instance(inv,mainSlot)?.definition,catalog[item.definition])) && (i!==mainSlot||!positions[offSlot]||compatibleOff(item.definition,definition(inv,offSlot)!)))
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
  const held=instance(inv,mainSlot),secondary=instance(inv,offSlot)
  const main=usable(inv,held)?held?.definition as Weapon:undefined
  const off=usable(inv,secondary)&&secondary&&Object.hasOwn(guards,secondary.definition)?secondary.definition as Equipment['off']:undefined
  const kit:Equipment={enabled:!held||!!main,main:main??'fist',off:off??'none',...variants(inv)}
  cache.set(inv,kit)
  return kit
}
export function bonuses(inv:Inventory) {
  const mods:Modifiers={}
  const resistances:Partial<Record<ElementId,number>>={}
  let criticalChance=0, criticalDamage=0
  for(let i=bagSize;i<inv.positions.length;i++){
    const gear=instance(inv,i),item=definition(inv,i)
    if(!item||!gear||!usable(inv,gear))continue
    if(item.quiverFor&&(!usable(inv,instance(inv,mainSlot))||instance(inv,mainSlot)?.definition!==item.quiverFor))continue
    for(const p of gear.properties??[])if(eligible(item,gear.rarity,p.id))mods[p.id]=(mods[p.id]??0)+p.value
    if(i===mainSlot)mods.baseScale=scaleBase(gear,1)
    if(i===offSlot)mods.guardScale=scaleBase(gear,1)
    if(item.armor)mods.armor=(mods.armor??0)+scaleBase(gear,item.armor)
    if(item?.resistances)for(const element of Object.keys(item.resistances) as ElementId[]){
      resistances[element]=(resistances[element]??0)+(item.resistances[element]??0)
    }
    criticalChance+=item?.criticalChance??0
    criticalDamage+=item?.criticalDamage??0
  }
  const kit=equipment(inv)
  const guard=kit.off==='none'?undefined:guards[kit.off]
  if(kit.main==='fist') criticalChance+=profiles.fist.criticalChance
  for(const key of elements)if(mods[key+'Res'])resistances[key]=(resistances[key]??0)+mods[key+'Res']
  return {criticalChance:criticalChance+(mods.criticalChance??0),criticalDamage:criticalDamage+(mods.criticalDamage??0),guard,weapon:kit.main,resistances,mods}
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

export function comparisonSlots(inv:Inventory,index:number){
  const item=definition(inv,index)
  if(!item)return []
  return slots.map((_,n)=>n+bagSize).filter(n=>n!==index&&fits(item,n)&&(n!==offSlot||compatibleOff(instance(inv,mainSlot)?.definition,item)))
}

export function usable(inv:Inventory,item?:ItemInstance){
  return !!item&&!broken(item)&&(item.requiredLevel??1)<=inv.level
}
export type WearEvent='weapon'|'shield'|'armor'
export function consume(inv:Inventory,index:number,amount=1):Inventory{
  const item=instance(inv,index)
  if(index<bagSize||!item||!usable(inv,item)||item.unbreakable||item.durability==null||!(amount>0))return inv
  const durability=Math.max(0,Math.min(item.maxDurability!,item.durability-amount*item.wear))
  const next={...inv,items:inv.items.map(v=>v===item?{...item,durability}:v)}
  // Wear alone must not invalidate a buffered attack with the same loadout.
  if(durability>0)cache.set(next,equipment(inv))
  return next
}
export function applyWear(inv:Inventory,event:WearEvent){
  if(event==='weapon')return consume(inv,mainSlot)
  if(event==='shield')return ['shield','big_shield'].includes(instance(inv,offSlot)?.definition??'')?consume(inv,offSlot):inv
  const index=inv.positions.findIndex((_,i)=>{
    const gear=instance(inv,i)
    return i>=bagSize&&gear&&!gear.unbreakable&&usable(inv,gear)&&category(catalog[gear.definition])==='armor'
  })
  return index<0?inv:consume(inv,index)
}
