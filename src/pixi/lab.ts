import {sets} from './content.ts'
import {catalog,bagSize,slots,fullMessage,starter,transfer,addItem,fits,characterLevel,discover,qualifyInventory,type Inventory} from './inventory.ts'
import {pool,requirement,type Trait} from './legend.ts'
import {category,type ItemInstance,type Options} from './equipmentData.ts'
export const builds={
 Archer:[4,7,9,'Seal'],
 Tank:[3,6,8,'Seal'],
 Poison:[4,12,7,'shield','Seal']
}
export function sample(parts:(number|string)[],limit=11){
 let inv:Inventory={...starter(),level:40,positions:starter().positions.fill(null),items:[]}
 const keys=parts.flatMap(p=>typeof p==='number'?sets[p-1].pieces.slice(0,limit).map(i=>i.id):[p])
 for(const key of keys){
  if(parts===builds.Poison&&['set4_Hands','set7_Necklace'].includes(key))continue
  const next=addItem(inv,key,catalog[key].setId?{}:{rarity:'LEGENDARY'})
  if(typeof next==='string')throw Error(next)
  const slot=next.positions.findIndex((id,i)=>!id&&i>=bagSize&&fits(catalog[key],i))
  const equipped=transfer(next,0,slot)
  if(typeof equipped==='string')throw Error(key+' '+equipped)
  inv=equipped
 }
 return discover(inv)
}
export function fixture(inv:Inventory,key:string,o:Options,trait?:Trait|'random',broken=false){
 const next=addItem(inv,key,o)
 if(typeof next==='string')throw Error(next)
 const it=next.items.at(-1)!
 if(it.rarity==='LEGENDARY'&&trait!=='random'){
  delete it.trait
  if(trait&&pool(key).includes(trait.id)){
   const state=trait.id.startsWith('LT')?trait.state:'ACTIVE'
   it.trait={...trait,state,progress:state==='AWAKENED'?requirement(trait.id)[1]:trait.progress}
  }
 }
 if(broken)it.durability=0
 return next
}
export function level(inv:Inventory,n:number){
 const next={...inv,level:characterLevel(n)}
 return inv.qualification?qualifyInventory(next,inv.qualification):next
}

export function library(query='',filter='',slot='',rarity=''){
 const tokens=query.trim().toLowerCase().split(/\s+/)
 return Object.entries(catalog).filter(([key,d])=>{
  if(filter&&category(d)!==filter||slot&&slot!==d.slot)return false
  if(rarity&&!!d.setId!==(rarity==='SET'))return false
  const words=[key,d.name,d.group,d.slot,d.type,category(d),d.setId?'set':'common uncommon rare legendary'].join(' ').toLowerCase()
  return tokens.every(t=>words.includes(t))
 })
}

// Build a preview in an empty bag. Only the explicit action below can publish it.
export function draft(key:string,o:Options,trait:Trait|'random'|undefined){
 const empty=starter()
 empty.items=[]
 empty.positions.fill(null)
 return fixture(empty,key,o,trait).items[0]
}

export function grant(inv:Inventory,item:ItemInstance,equip=false,preferred?:number):Inventory{
 const bag=inv.positions.slice(0,bagSize).indexOf(null)
 if(bag<0)throw Error(fullMessage)
 const copy={...structuredClone(item),id:crypto.randomUUID()}
 const positions=inv.positions.slice()
 positions[bag]=copy.id
 const next={...inv,items:[...inv.items,copy],positions}
 if(!equip)return next
 const targets=slots.map((_,i)=>i+bagSize).filter(i=>fits(catalog[item.definition],i))
 const dest=preferred??targets.find(i=>!positions[i])??targets[0]
 if(!targets.includes(dest))throw Error('No compatible equipment slot')
 const result=transfer(next,bag,dest)
 if(typeof result==='string')throw Error(result)
 return result
}
