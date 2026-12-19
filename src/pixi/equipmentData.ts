import {elements} from './elements.ts'
import type {ItemDefinition} from './inventory.ts'

export const grades={E:.8,D:.9,C:1,B:1.15,A:1.3,'A+':1.45,S:1.65,'S+':1.9}
export type Grade=keyof typeof grades
function material(grades:Grade[],min:number,max:number,durability:number){return {grades,min,max,durability}}
export const materials={
  Iron:material(['E','D','C'],1,10,100),Steel:material(['C','B'],8,18,150),
  Platinum:material(['B','A'],16,26,200),Mithril:material(['A','A+'],24,32,260),
  Orichalcum:material(['A+','S'],30,38,340),Adamantite:material(['S+'],40,40,450)
}
export type Material=keyof typeof materials
export function validGrade(m:Material,g:Grade){return Object.hasOwn(materials,m)&&materials[m].grades.includes(g)}
function rarity(color:string,tint:string,min:number,max:number,life:number,wear:number,creator='',inscription=''){
  return {color,tint,min,max,life,wear,creator,inscription}
}
export const rarities={
  COMMON:rarity('','',0,0,1,1),
  UNCOMMON:{...rarity('#56D88A','#56D88A26',1,2,1,1),dismantle:'green'},
  RARE:{...rarity('#569DFF','#569DFF26',3,4,1,1),dismantle:'blue'},
  LEGENDARY:{...rarity('#FF545D','#FF545D30',5,5,5,.5,'Legendary Blacksmith','Forged by the Legendary Blacksmith.'),optionalSixth:true},
  RUNES:{...rarity('#98765B','#503B302E',0,0,0,0),reserved:true,sources:['Dwarven craftsmanship','Existing owners']},
  SET:{...rarity('#BD78FF','#BD78FF26',0,0,2,1,'Sup — Sorcerer of the Umbral Prism','Enchanted by Sup, Sorcerer of the Umbral Prism.'),reserved:true,minPieces:2,maxPieces:11,autoRepair:true}
}
export type Rarity=keyof typeof rarities
export type Category='weapon'|'quiver'|'guard'|'armor'|'accessory'
export type ItemType='melee'|'ranged'|'magic'|'quiver'|'guard'|'armor'|'accessory'
export function category(d:ItemDefinition):Category{
  if(d.category)return d.category
  if(d.slot==='Main hand')return 'weapon'
  if(d.slot==='Off-hand')return 'guard'
  return ['Head','Chest','Hands','Feet','Legs'].includes(d.slot)?'armor':'accessory'
}
export type Roll={id:string,value:number,standout?:boolean}
export type ItemInstance={
  id:string,definition:string,rarity:Rarity,material:Material,grade:Grade,requiredLevel:number,
  properties:Roll[],durability:number|null,maxDurability:number|null,wear:number,
  unbreakable:boolean,autoRepair?:boolean,creator?:string,rarityColor?:string,
  special?:{inscription?:string,effects?:string[],[key:string]:unknown},
  set?:{id:string,size:number,thresholds:number[],bonuses?:string[],fullEffect?:string}
}
export type Options=Partial<Pick<ItemInstance,'rarity'|'grade'|'material'|'requiredLevel'>>
const offensive:Category[]=['weapon','quiver','armor','accessory']
const defensive:Category[]=['armor','accessory','guard']
const types:ItemType[]=['melee','ranged','magic','quiver','guard','armor','accessory']
function property(id:string,name:string,min:number,max:number,categories:Category[],eligible=types,percent=false,weight=1){
  return {id,name,min,max,categories,types:eligible,weight,kind:percent?'percent':'flat',valueType:'number',
    rarities:['UNCOMMON','RARE','LEGENDARY'] as Rarity[],standout:[max+1,max*2]}
}
const defs=[
  property('physical','Physical damage',1,3,offensive,['melee','ranged','quiver','armor','accessory']),
  property('melee','Melee damage',1,3,offensive,['melee']),
  property('ranged','Ranged damage',1,3,offensive,['ranged','quiver']),
  property('magic','Magic damage',1,3,offensive,['magic']),
  property('criticalChance','Critical rate',1,2,offensive,types,true),
  property('criticalDamage','Critical damage',2,5,offensive,types,true),
  property('accuracy','Accuracy',1,3,offensive,['ranged','quiver'],true),
  property('knockback','Knockback',1,3,offensive),
  property('velocity','Projectile speed',2,5,offensive,['magic','ranged','quiver'],true),
  property('speed','Attack speed',1,3,offensive,types,true),
  property('buildup','Status buildup',1,3,['weapon'],['magic','melee','ranged'],true),
  property('armor','Armor',1,4,defensive,types,false,4),
  property('health','Max HP',3,8,defensive,types,false,4),
  property('mana','Max MP',2,5,defensive,types,false,3),
  ...['STR','CON','DEX','AGI','INT'].map(k=>property(k,k,1,2,['armor','accessory'])),
  ...elements.map(k=>property(k,k+' damage',1,2,['weapon'],['magic','melee','ranged'])),
  ...elements.map(k=>property(k+'Res',k+' resistance',2,4,defensive,types,true,3))
]
export const properties=Object.fromEntries(defs.map(d=>[d.id,d]))
export function eligible(d:ItemDefinition,r:Rarity,id:string){
  const p=properties[id]
  return !!p?.categories?.includes(category(d))&&p.types.includes(d.type??category(d) as ItemType)&&p.rarities.includes(r)&&(!d.allowedProperties||d.allowedProperties.includes(id))
}
export function rollProperties(d:ItemDefinition,r:Rarity,rng:()=>number){
  const {min,max}=rarities[r]
  if(!max)return []
  const count=min+Math.floor(rng()*(max-min+1))
  const pool=defs.filter(p=>eligible(d,r,p.id))
  if(pool.length<count)throw Error('No compatible property pool')
  const star=r==='LEGENDARY'?Math.floor(rng()*count):-1
  return Array.from({length:count},(_,i)=>{
    let cursor=rng()*pool.reduce((n,p)=>n+p.weight,0)
    const [p]=pool.splice(pool.findIndex(p=>(cursor-=p.weight)<0),1)
    const [lo,hi]=i===star?p.standout:[p.min,p.max]
    return {id:p.id,value:lo+Math.floor(rng()*(hi-lo+1)),standout:i===star}
  })
}
export function createInstance(id:string,key:string,d:ItemDefinition,o:Options={},rng=Math.random):ItemInstance{
  const material=o.material??'Iron',grade=o.grade??materials[material]?.grades.at(-1),rarity=o.rarity??'COMMON'
  if(!grade||!validGrade(material,grade))throw Error('Invalid material and grade')
  const quality=rarities[rarity]
  if(!quality||'reserved' in quality)throw Error('Rarity unavailable')
  const m=materials[material],requiredLevel=o.requiredLevel??d.requiredLevel??m.min
  if(!Number.isInteger(requiredLevel)||requiredLevel<m.min||requiredLevel>m.max)throw Error('Invalid required level')
  const maxDurability=m.durability*quality.life
  return {id,definition:key,material,grade,rarity,requiredLevel,properties:rollProperties(d,rarity,rng),
    durability:maxDurability,maxDurability,wear:quality.wear,unbreakable:false,...(quality.creator?{creator:quality.creator}:{})}
}
// Restore stored rolls verbatim. Legacy items use a neutral grade and never invoke RNG.
export function migrate(item:ItemInstance,d:ItemDefinition):ItemInstance{
  const fallback=createInstance(item.id,item.definition,{...d,requiredLevel:1})
  const out={...fallback,...structuredClone(item)}
  if(!validGrade(out.material,out.grade)){out.material='Iron';out.grade='C'}
  if(!Object.hasOwn(rarities,out.rarity))out.rarity='COMMON'
  const q=rarities[out.rarity],m=materials[out.material]
  out.requiredLevel=Number.isInteger(item.requiredLevel)?Math.max(m.min,Math.min(m.max,item.requiredLevel)):m.min
  const seen=new Set<string>()
  out.properties=Array.isArray(item.properties)?item.properties.filter(p=>{
    if(!p||!eligible(d,out.rarity,p.id)||seen.has(p.id)||!Number.isFinite(p.value))return false
    seen.add(p.id);return true
  }).slice(0,q.max).map(p=>({...p})):[]
  out.wear=q.wear
  out.unbreakable=out.rarity==='RUNES'||!!item.unbreakable
  const maximum=typeof item.maxDurability==='number'&&item.maxDurability>0?item.maxDurability:m.durability*q.life
  out.maxDurability=out.unbreakable?null:maximum
  out.durability=out.unbreakable?null:Math.max(0,Math.min(maximum,item.durability??maximum))
  return out
}
export function broken(item?:ItemInstance){return !!item&&!item.unbreakable&&item.durability===0}
export function qualityOf(item:ItemInstance){return rarities[item.rarity]??rarities.COMMON}
export function scaleBase(item:ItemInstance|undefined,value:number){return value*grades[item?.grade??'C']}
export type Modifiers=Record<string,number>
export function effectiveAttributes<T extends Record<'STR'|'DEX'|'AGI'|'INT'|'CON',number>>(a:T,m:Modifiers={}){
  const result={...a}
  for(const key of ['STR','DEX','AGI','INT','CON'] as const)result[key]=a[key]+(m[key]??0)
  return result
}

