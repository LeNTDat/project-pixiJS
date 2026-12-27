import {traits,sets} from './content.ts'
import type {ItemDefinition,Inventory} from './inventory.ts'
import type {ItemInstance,Modifiers} from './equipmentData.ts'

export type Trait={id:string,state:'ACTIVE'|'SEALED'|'AWAKENED',progress:number}
export const odds={trait:.3,common:.65,uncommon:.30,sealed:.3}
export function pool(key:string){
 return Object.keys(traits).filter(id=>!traits[id].key||traits[id].key===key)
}
export function drawTrait(key:string,rng:()=>number):Trait|undefined{
 if(rng()>=odds.trait)return
 const n=rng(),tier=n<odds.common?'CT':n<odds.common+odds.uncommon?'UT':'LT'
 const choices=pool(key).filter(k=>k.startsWith(tier))
 if(!choices.length)return
 const id=choices[Math.floor(rng()*choices.length)]
 return {id,state:tier==='LT'&&rng()<odds.sealed?'SEALED':'ACTIVE',progress:0}
}
export type EventKind='slime'|'orc'|'behind'|'distance'|'perfect'|'dodge'|'elemental'|'combo'|'hit'|'cast'|'block'
export function requirement(id:string):[EventKind,number]{
 switch(id){
 case 'LT01':return ['slime',1000]
 case 'LT17':return ['orc',300]
 case 'LT09':return ['behind',500]
 case 'LT28':return ['distance',500]
 case 'LT43':case 'LT44':return ['perfect',200]
 case 'LT57':case 'LT14':case 'LT15':return ['dodge',300]
 case 'LT37':return ['elemental',100000]
 case 'LT45':case 'LT46':return ['block',250]
 case 'LT60':case 'LT02':case 'LT21':return ['combo',200]
 default:return ['wand','staff','staff_1h'].includes(traits[id].key)?['cast',300]:['hit',500]
 }
}
export function progress(inv:Inventory,kind:EventKind,n:number,equipped:Set<string>){
 let changed=false
 const items=inv.items.map(item=>{
  const t=item.trait
  if(!t||t.state!=='SEALED'||!equipped.has(item.id)||item.durability===0||item.requiredLevel>inv.level||!(n>0))return item
  const [event,goal]=requirement(t.id)
  if(kind!==event)return item
  changed=true
  const progress=Math.min(goal,t.progress+n)
  const trait:Trait={...t,progress,state:progress>=goal?'AWAKENED':'SEALED'}
  return {...item,trait}
 })
 return changed?{...inv,items}:inv
}
export function active(item?:ItemInstance){
 return item?.rarity==='LEGENDARY'&&item.durability!==0&&item.trait?.state!=='SEALED'?item?.trait?.id:undefined
}
export function register(catalog:Record<string,ItemDefinition>){
 const armor:Record<string,number>={Head:4,Chest:8,Legs:6,Feet:3,Hands:3}
 for(const slot of [...Object.keys(armor),'Ring','Necklace','Seal']){
  const isArmor=!!armor[slot]
  catalog[slot]={name:'Iron '+slot,slot:slot as ItemDefinition['slot'],category:isArmor?'armor':'accessory',
    group:isArmor?'Armor':'Accessories',armor:armor[slot],weight:isArmor?armor[slot]/2:.3}
 }
 catalog.wooden_seal={name:'Wooden Seal',slot:'Seal',category:'accessory',weight:.3,group:'Recovery Seal',requiredLevel:1,fixedRarity:'COMMON',seal:{kind:'Recovery',manaRegen:.1,staminaRegen:.1}}
 const themes=['STR','INT','CON','AGI','INT','health','criticalDamage','CON','DEX','INT','AGI','DEX','AGI','iceRes','STR']
 for(const s of sets)for(const [j,p] of s.pieces.entries()){
  const d=catalog[p.key],weapon=d.category==='weapon',guard=d.category==='guard',quiver=d.category==='quiver'
  const fixed=weapon?[[d.type==='magic'?'magic':d.type==='ranged'?'ranged':'physical',3],['criticalDamage',5]]:
    quiver?[['velocity',5],['accuracy',3]]:guard?[['armor',4],[p.key==='shield'?'health':'mana',5]]:
    [[themes[s.id-1],s.id===6?8:2],[j%2?'mana':'armor',j%2?5:3]]
  catalog[p.id]={...d,name:p.name,group:s.name,baseKey:p.key,setId:s.id,art:p.id,
    requiredLevel:s.id<=2?30:s.id<=5?24:16,
    fixed:fixed.map(([id,value])=>({id:String(id),value:Number(value)}))}
 }
}
export function aggregate(gear:ItemInstance[],mods:Modifiers){
 const pieces:Record<number,string[]>={}
 for(const it of gear){
  const id=active(it)
  if(id){
   const limit=id.startsWith('CT')?3:id.startsWith('UT')?2:1
   mods[id]=Math.min(limit,(mods[id]??0)+1)
   if(it.trait?.state==='AWAKENED')mods[id+'+']=1
  }
  if(it.set){
   const n=Number(it.set.id)
   const list=pieces[n]??=[]
   if(!list.includes(it.definition))list.push(it.definition)
  }
 }
 for(const [id,list] of Object.entries(pieces))mods['S'+id]=list.length
 const add=(id:string,n:number)=>mods[id]=(mods[id]??0)+n
 if(mods.S1>=2){add('STR',15);add('CON',10)}
 if(mods.S2>=2)add('INT',20)
 if(mods.S4>=2){add('AGI',10);add('DEX',5)}
 if(mods.S4>=4){add('criticalChance',10);add('criticalDamage',30)}
 if(mods.S5>=4)add('INT',15)
 if(mods.S7>=2){add('criticalChance',8);add('criticalDamage',25)}
 if(mods.S14>=2)add('iceRes',20)
 if(mods.S15>=2){add('STR',15);add('fireRes',15)}
 return pieces
}
