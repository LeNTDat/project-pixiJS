import {active,aggregate,register,progress,type EventKind} from './legend.ts'
import {sets} from './content.ts'
import {broken,category,createInstance,eligible,migrate,scaleBase,type ItemInstance,type Options,type Category,type ItemType,type Modifiers} from './equipmentData.ts'
export type {ItemInstance} from './equipmentData.ts'
import {elements} from './elements.ts'
import type {ElementId} from './elements.ts'
import { profiles, guards, type Weapon } from './arsenal.ts'
import type { Equipment } from './combat'
import type { Attributes,Stats } from './rules'
import {missingRequirement} from './itemRequirements.ts'

import type {SealEffect} from './seals.ts'
import {restoreTreasure,type Treasure} from './treasure.ts'
import {playerLevel,validExp} from './progression.ts'
export const characterLevel=playerLevel
export const bagSize = 16
export const slots = ['Head','Chest','Legs','Feet','Hands','Ring 1','Ring 2','Necklace','Seal','Main hand','Off-hand'] as const
type Slot = typeof slots[number]
export const mainSlot = bagSize + slots.indexOf('Main hand')
export const offSlot = bagSize + slots.indexOf('Off-hand')
export type ItemDefinition = {
  baseKey?:string,setId?:number,art?:string,fixed?:ItemInstance['properties'],category?:Category,type?:ItemType,armor?:number,requiredLevel?:number,allowedProperties?:string[],quiverFor?:Weapon,
  rarityColor?:string, name:string, slot:Slot | 'Ring', weight:number, twoHanded?:boolean,
  resistances?:Partial<Record<ElementId,number>>,
  group?:string, criticalChance?:number, criticalDamage?:number, seal?:SealEffect, fixedRarity?:'COMMON'
}

export const catalog: Record<string,ItemDefinition> = {}
for (const [id,w] of Object.entries(profiles)) {
  if (id!=='fist') catalog[id]={...w,slot:'Main hand',category:'weapon',type:w.cost?'magic':w.speed?'ranged':'melee'}
}
for (const [id,g] of Object.entries(guards)) catalog[id]={...g,group:'Off-hand',slot:'Off-hand',category:'guard',type:'guard'}

for(const [key,name,quiverFor,weight] of [['arrow_quiver','Arrow Quiver','bow',1],['bolt_quiver','Bolt Quiver','crossbow',1.5]] as const)
  catalog[key]={name,weight,quiverFor,slot:'Off-hand',category:'quiver',type:'quiver',group:'Quiver'}
register(catalog)
export function baseKey(k:string){return catalog[k]?.baseKey??k}
export function compatibleOff(main:string|undefined,off:ItemDefinition){
  return off.quiverFor?!!main&&off.quiverFor===baseKey(main):!main||!catalog[main]?.twoHanded
}
export function reservedOff(inv:Inventory){
  const key=instance(inv,mainSlot)?.definition
  return lockedOff(inv)&&!Object.values(catalog).some(d=>key&&d.quiverFor===baseKey(key))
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
  qualification?:Attributes,discovered?:number[],level:number,exp?:number,treasure?:Treasure,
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
    if(dest>=bagSize&&moving){
      const reason=equipRequirement(inv,moving)
      if(reason)return reason
    }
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
  return discover(next)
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
export function newCharacter(){
  const inv=starter()
  const seal=createInstance('starter-wooden-seal','wooden_seal',catalog.wooden_seal)
  inv.items.push(seal)
  inv.positions[bagSize+slots.indexOf('Seal')]=seal.id
  return inv
}
export function restore(data:unknown):Inventory {
  if (data==null) return newCharacter()
  if (typeof data!=='object') return starter()
  const saved=data as Partial<Inventory>
  if (!Array.isArray(saved.items) || !Array.isArray(saved.positions)) return starter(data)
  const items:ItemInstance[]=[]
  const positions=Array(bagSize+slots.length).fill(null)
  const inv={...(saved.treasure===undefined?{}:{treasure:restoreTreasure(saved.treasure)}),...(Array.isArray(saved.discovered)?{discovered:saved.discovered}:{}),level:characterLevel(saved.level),...(saved.exp===undefined?{}:{exp:validExp(characterLevel(saved.level),saved.exp)}),items,positions,...variants(saved)}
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
  const main=usable(inv,held)?baseKey(held!.definition) as Weapon:undefined
  const off=usable(inv,secondary)&&secondary&&compatibleOff(main,catalog[secondary.definition])&&Object.hasOwn(guards,baseKey(secondary.definition))?baseKey(secondary.definition) as Equipment['off']:undefined
  const kit:Equipment={enabled:!held||!!main,main:main??'fist',off:off??'none',...variants(inv)}
  if(held&&main&&main!=='melee_2h'&&!catalog[held.definition].setId)kit.standard={main:held.material}
  if(secondary&&usable(inv,secondary)&&!catalog[secondary.definition].setId){
    const d=catalog[secondary.definition]
    if(off||d.quiverFor===main&&main)(kit.standard??={})[off?'off':'quiver']=secondary.material
  }
  if(main==='melee_2h'&&held)kit.sword=catalog[held.definition].setId===15?'Dragon':held.material
  for(let n=bagSize;n<inv.positions.length;n++){
    const it=instance(inv,n)
    if(!it||!usable(inv,it))continue
    const d=catalog[it.definition]
    if(n===offSlot&&!compatibleOff(main,d)||!d.setId&&!d.armor)continue
    if(!d.setId&&d.armor)(kit.armor??={})[d.slot]=it.material
    ;(kit.layers??={})[d.quiverFor?'Quiver':d.slot]=it.definition
  }
  cache.set(inv,kit)
  return kit
}
export function bonuses(inv:Inventory, specialEffects=true) {
  const mods:Modifiers={},worn:ItemInstance[]=[]
  let seal:SealEffect|undefined,sealId:string|undefined
  const resistances:Partial<Record<ElementId,number>>={}
  let criticalChance=0, criticalDamage=0
  for(let i=bagSize;i<inv.positions.length;i++){
    const gear=instance(inv,i),item=definition(inv,i)
    if(!item||!gear||!usable(inv,gear))continue
    if(item.quiverFor&&(!usable(inv,instance(inv,mainSlot))||baseKey(instance(inv,mainSlot)!.definition)!==item.quiverFor))continue
    worn.push(gear)
    if(item.seal){seal=item.seal;sealId=gear.id}
    for(const p of [...gear.properties??[],...(item.setId?gear.enchantments??[]:[])])if(item.setId||eligible(item,gear.rarity,p.id))mods[p.id]=(mods[p.id]??0)+p.value
    if(i===mainSlot)mods.baseScale=scaleBase(gear,1)
    if(i===offSlot)mods.guardScale=scaleBase(gear,1)
    if(item.armor)mods.armor=(mods.armor??0)+scaleBase(gear,item.armor)
    if(item?.resistances)for(const element of Object.keys(item.resistances) as ElementId[]){
      resistances[element]=(resistances[element]??0)+(item.resistances[element]??0)
    }
    criticalChance+=item?.criticalChance??0
    criticalDamage+=item?.criticalDamage??0
  }
  if(mods.guardEfficiency)mods.guardScale=(mods.guardScale??1)*(1+mods.guardEfficiency/100)
  const pieces=specialEffects?aggregate(worn,mods):{}
  const kit=equipment(inv)
  const guard=kit.off==='none'?undefined:guards[kit.off]
  if(kit.main==='fist') criticalChance+=profiles.fist.criticalChance
  for(const key of elements){
    const n=(mods[key+'Res']??0)+(mods.S2>=10?20:0)+(mods.S5>=2?10:0)
    if(n)resistances[key]=(resistances[key]??0)+n
  }
  return {criticalChance:criticalChance+(mods.criticalChance??0),criticalDamage:criticalDamage+(mods.criticalDamage??0),guard,weapon:kit.main,resistances,mods,pieces,worn,seal,sealId}
}
export function weights(inv:Inventory,stats:Stats,specialEffects=true) {
  let bag=0,equipped=0
  inv.positions.forEach((id,i)=>{
    if(!id)return
    const weight=definition(inv,i)!.weight*(specialEffects&&active(instance(inv,i))==='CT05'?.75:1)
    if(i<bagSize)bag+=weight
    else equipped+=weight
  })
  bag=+bag.toFixed(3);equipped=+equipped.toFixed(3)
  const total=+(bag+equipped).toFixed(3), capacity=stats.carryWeight, ratio=total/capacity
  return {bag,equipped,total,capacity,ratio,category:ratio<=.5?'Light':ratio<=.8?'Normal':ratio<=1?'Heavy':'Overweight'}
}

export function comparisonSlots(inv:Inventory,index:number){
  const item=definition(inv,index)
  if(!item)return []
  return slots.map((_,n)=>n+bagSize).filter(n=>n!==index&&fits(item,n)&&(n!==offSlot||compatibleOff(instance(inv,mainSlot)?.definition,item)))
}

export function equipRequirement(inv:Inventory,item:ItemInstance){
  if((item.requiredLevel??1)>inv.level)return 'Requires level '+item.requiredLevel
  const missing=inv.qualification&&missingRequirement(baseKey(item.definition),item.material,inv.qualification)
  if(missing)return 'Requires '+missing[1]+' '+missing[0]+'.'
}
export function qualifyInventory(inv:Inventory,natural:Attributes):Inventory{
  const positions=inv.positions.slice()
  const next={...inv,positions,qualification:{...natural}}
  for(let i=bagSize;i<positions.length;i++){
    const item=instance(next,i)
    if(!item)continue
    const incompatible=i===offSlot&&!compatibleOff(
      usable(next,instance(next,mainSlot))?instance(next,mainSlot)?.definition:undefined,catalog[item.definition])
    if(!equipRequirement(next,item)&&!incompatible)continue
    const free=positions.slice(0,bagSize).indexOf(null)
    if(free<0)continue
    positions[free]=item.id
    positions[i]=null
  }
  const unchanged=inv.qualification&&Object.entries(natural).every(([key,value])=>value===inv.qualification![key as keyof Attributes])
  return unchanged&&positions.every((id,i)=>id===inv.positions[i])?inv:next
}
export function usable(inv:Inventory,item?:ItemInstance){
  return !!item&&!broken(item)&&!equipRequirement(inv,item)
}
export type WearEvent='weapon'|'shield'|'armor'
export function consume(inv:Inventory,index:number,amount=1):Inventory{
  const item=instance(inv,index)
  if(index<bagSize||!item||!usable(inv,item)||item.unbreakable||item.durability==null||!(amount>0))return inv
  const durability=Math.max(0,Math.min(item.maxDurability!,item.durability-amount*item.wear*(active(item)==='CT06'?.8:1)))
  const next={...inv,items:inv.items.map(v=>v===item?{...item,durability}:v)}
  // Wear alone must not invalidate a buffered attack with the same loadout.
  if(durability>0)cache.set(next,equipment(inv))
  return next
}
export function applyWear(inv:Inventory,event:WearEvent){
  if(event==='weapon')return consume(inv,mainSlot)
  if(event==='shield')return ['shield','big_shield'].includes(baseKey(instance(inv,offSlot)?.definition??''))?consume(inv,offSlot):inv
  const index=inv.positions.findIndex((_,i)=>{
    const gear=instance(inv,i)
    return i>=bagSize&&gear&&!gear.unbreakable&&usable(inv,gear)&&category(catalog[gear.definition])==='armor'
  })
  return index<0?inv:consume(inv,index)
}
export function discover(inv:Inventory){
 const found=new Set(inv.discovered)
 const {pieces}=bonuses(inv)
 for(const s of sets.slice(0,5))if(pieces[s.id]?.length===s.pieces.length)found.add(s.id)
 return found.size===(inv.discovered?.length??0)?inv:{...inv,discovered:[...found]}
}
export function awaken(inv:Inventory,kind:EventKind,n=1){
 return progress(inv,kind,n,new Set(bonuses(inv).worn.map(it=>it.id)))
}
export function repairItem(it:ItemInstance,ms:number){
  if(!it.set||it.durability==null||it.durability>=it.maxDurability!)return it
  const elapsed=(it.repairMs??0)+ms
  return {...it,durability:Math.min(it.maxDurability!,it.durability+Math.floor(elapsed/30000)),repairMs:elapsed%30000}
}
export function repair(inv:Inventory,ms:number){
  let changed=false
  const items=inv.items.map(it=>{
    if(inv.positions.indexOf(it.id)<bagSize)return it
    const repaired=repairItem(it,ms)
    if(repaired!==it)changed=true
    return repaired
  })
  return changed?{...inv,items}:inv
}