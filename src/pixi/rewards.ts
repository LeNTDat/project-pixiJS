import {catalog} from './inventory.ts'
import {createInstance,materials,type Material,type ItemInstance,type Rarity} from './equipmentData.ts'
import type {Rank,Spawn} from './enemyStats.ts'
import type {Ground} from './ground.ts'
import {materialNames,type MaterialId} from './treasure.ts'
import {enemyExp} from './progression.ts'

export const lootRanks=['Normal','Veteran','Elite','Champion','Mini Boss','Boss'] as const
export const lootRarities=['COMMON','UNCOMMON','RARE','LEGENDARY','SET'] as const
export const baseChance=[10,15,25,40,65,100]
export const rarityWeights=[
 [8500,1400,100,0,0],[6000,3200,799,1,0],[3000,4700,2200,100,0],
 [0,4000,5600,350,50],[0,2000,7200,600,200],[0,0,8500,1200,300],
]
export const equippedChance={COMMON:20,UNCOMMON:15,RARE:10,LEGENDARY:4,SET:2,RUNES:0}
// Approved reserve-only rates from enemy-equipment-loot.md.
export const reserveChance={COMMON:20,UNCOMMON:12,RARE:6,LEGENDARY:1,SET:.5,RUNES:0}
const materialRank=[1,1.2,1.5,1.8,2,2.5]
const copperRank=[[1,3],[2,5],[4,8],[8,15],[20,40],[50,100]]
const swallowRank=[[10,1,1],[20,1,1],[35,1,2],[50,1,3],[75,2,4],[100,3,5]]
const draw=<T,>(values:T[],rng:()=>number)=>values[Math.floor(rng()*values.length)]
const integer=(low:number,high:number,rng:()=>number)=>low+Math.floor(rng()*(high-low+1))
export function lootRarity(rank:Rank,roll:number){
 let cursor=roll*10000
 return lootRarities[rarityWeights[lootRanks.indexOf(rank)].findIndex(weight=>(cursor-=weight)<0)]
}
export function materialChance(config:Pick<Spawn,'species'|'rank'>){
 return Math.min(.9,(config.species==='Slime'?.35:config.species==='Dragon'?0:.3)*materialRank[lootRanks.indexOf(config.rank)])
}
function generate(level:number,rarity:Rarity,id:string,rng:()=>number){
 const choices=Object.entries(catalog).filter(([,item])=>(!item.fixedRarity||item.fixedRarity===rarity)&&!!item.setId===(rarity==='SET')&&(item.requiredLevel??1)<=level)
 const valid=choices.filter(([,item])=>rarity==='SET'||Object.values(materials).some(m=>m.min<=level&&(!item.requiredLevel||item.requiredLevel>=m.min&&item.requiredLevel<=m.max)))
 if(!valid.length)return
 const [key,definition]=draw(valid,rng)
 if(rarity==='SET')return createInstance(id,key,definition,{},rng)
 const material=draw((Object.keys(materials) as Material[]).filter(m=>materials[m].min<=level&&(!definition.requiredLevel||definition.requiredLevel>=materials[m].min&&definition.requiredLevel<=materials[m].max)),rng)
 const stats=materials[material]
 return createInstance(id,key,definition,{rarity,material,grade:draw(stats.grades,rng),
  requiredLevel:definition.requiredLevel??integer(stats.min,Math.min(level,stats.max),rng)},rng)
}
export type StoredLoot={items:ItemInstance[];copper:number;natural?:boolean}
export function swallowedLoot(config:Spawn,id:string,rng:()=>number):StoredLoot|undefined{
 if(config.species!=='Slime')return
 const [chance,min,max]=swallowRank[lootRanks.indexOf(config.rank)]
 if(rng()*100>=chance)return
 const count=integer(min,max,rng),items:ItemInstance[]=[]
 for(let i=0;i<count;i++){
  const rarity=lootRarity(config.rank,rng()),item=generate(config.level,rarity,id+'-stored-'+i,rng)
  if(!item)continue
  const maximum=item.maxDurability!
  item.durability=integer(Math.ceil(maximum*.1),Math.floor(maximum*.6),rng)
  items.push(item)
 }
 return {items,copper:0,natural:true}
}
export type RewardInput={config:Spawn;x:number;equipped?:readonly ItemInstance[];reserve?:readonly ItemInstance[];stored?:StoredLoot}
export function resolveRewards(input:RewardInput,playerLevel:number,id:string,rng:()=>number,fixture?:{base?:Rarity}){
 const {config,x}=input,rank=lootRanks.indexOf(config.rank)
 const origin={origin:'enemy_loot' as const,x,age:0}
 const ground:Ground[]=[]
 const ids=new Set<string>(),rolls:{source:string;id:string;result:string}[]=[]
 const place=(item:ItemInstance)=>{if(!ids.has(item.id)){ids.add(item.id);ground.push({...origin,item})}}
 if(fixture?.base||rng()*100<baseChance[rank]){
  const rarity=fixture?.base??lootRarity(config.rank,rng())
  const item=generate(config.level,rarity,id+'-base',rng)
  rolls.push({source:'Base',id:rarity,result:item?'Dropped':'No eligible catalog item'})
  if(item)place(item)
 }else rolls.push({source:'Base',id:config.rank,result:'No drop'})
 const tried=new Set<string>()
 for(const [source,items,odds] of [['Equipped',input.equipped,equippedChance],['Reserve',input.reserve,reserveChance]] as const){
  for(const item of items??[]){
   if(tried.has(item.id)||item.durability===0||!odds[item.rarity])continue
   tried.add(item.id)
   const hit=rng()*100<odds[item.rarity]
   rolls.push({source,id:item.id,result:hit?'Dropped':'No drop'})
   if(hit)place(item)
  }
 }
 const mat=(config.species==='Slime'?config.profile.toLowerCase()+'_core':config.species.toLowerCase()+'_ear') as MaterialId
 if(Object.hasOwn(materialNames,mat)){
  const hit=rng()<materialChance(config)
  if(hit)ground.push({...origin,kind:'material',id:id+'-material',material:mat,quantity:1})
  rolls.push({source:'Material',id:mat,result:hit?'Dropped':'No drop'})
 }
 const [low,high]=copperRank[rank]
 const copper=integer(config.level*low,config.level*high,rng)
 ground.push({...origin,kind:'currency',id:id+'-currency',copper})
 rolls.push({source:'Currency',id:'Copper',result:String(copper)})
 if(config.species==='Slime'&&input.stored){
  for(const item of input.stored.items){
   if(item.durability===0||ids.has(item.id))continue
   const hit=!input.stored.natural||rng()*100<reserveChance[item.rarity]
   if(hit)place(item)
   rolls.push({source:'Stored',id:item.id,result:hit?'Dropped':'No drop'})
  }
  if(Number.isSafeInteger(input.stored.copper)&&input.stored.copper>0){
   ground.push({...origin,kind:'currency',id:id+'-stored-currency',copper:input.stored.copper})
   rolls.push({source:'Stored',id:'Copper',result:String(input.stored.copper)})
  }
 }
 return {ground,rolls,xp:enemyExp(playerLevel,config)}
}
