import {bagSize,baseKey,catalog,compatibleOff,fits,instance,weights,mainSlot,offSlot,slots,type Inventory} from './inventory.ts'
import {createInstance,eligible,materials,type Material,type Rarity} from './equipmentData.ts'
import {enemyStats,equippedEnemyStats,ranks,type Kit,type Spawn} from './enemyStats.ts'

const mainWeapons:Partial<Record<string,Kit[]>>={
 Warrior:['sword','axe','mace','hammer'],Defender:['sword','mace','hammer'],Knight:['sword','greatsword'],
 Berserker:['greatsword','heavy','smash'],Spearman:['spear','polearm'],Rogue:['dagger','shuriken'],
 Assassin:['dagger','dual'],Brawler:['cestus'],Archer:['bow'],Marksman:['crossbow'],
 Mage:['wand','staff1','staff'],Shaman:['wand','staff1','staff'],
}
const weaponKeys:Partial<Record<Kit,string>>={sword:'melee_1h',greatsword:'melee_2h',heavy:'great_axe',smash:'great_hammer',staff1:'staff_1h',dual:'dual_dagger'}
const ordered=['Main hand','Off-hand','Head','Chest','Legs','Hands','Feet','Ring 1','Ring 2','Necklace','Seal'] as const
const slotOdds=[
 [100,30,20,40,30,15,25,5,2,5,0],[100,50,40,65,50,35,45,15,10,15,5],
 [100,70,65,85,75,60,70,35,25,35,15],[100,85,85,100,90,80,90,60,50,60,35],
 [100,100,100,100,100,100,100,85,75,85,65],[100,100,100,100,100,100,100,100,100,100,100],
]
const rarityIds=['COMMON','UNCOMMON','RARE','LEGENDARY','SET'] as const
const rarityOdds=[[84,15,1,0,0],[60,32,8,0,0],[25,50,24,.8,.2],[10,35,51,3,1],[0,20,65,10,5],[0,5,60,20,15]]
const materialOdds=[[100,0,0,0,0,0],[65,35,0,0,0,0],[15,55,30,0,0,0],[0,20,55,25,0,0],[0,5,25,50,20,0],[0,0,15,35,50,0],[0,0,5,25,60,10]]
const maxLegendary=[0,0,1,2,3,5]
const durability=[[20,65],[30,75],[40,80],[50,85],[60,90],[70,95]]
const setOdds=[1,.75,.4,.1,.01,.005,.005,.005,.005,.005,.001]
const completion=(size:number)=>size===2?.2:size===3?.15:size===4?.1:size===5?.05:.01
const definitions=Object.entries(catalog).sort(([a],[b])=>a<b?-1:a>b?1:0)
const rows=ordered.map(slot=>definitions.filter(([,d])=>fits(d,bagSize+slots.indexOf(slot))))

export function equipmentRandom(seed:number){
 let state=seed>>>0
 return ()=>{
  state=(state+0x6D2B79F5)>>>0
  let t=Math.imul(state^(state>>>15),state|1)
  t^=t+Math.imul(t^(t>>>7),t|61)
  return ((t^(t>>>14))>>>0)/4294967296
 }
}
function weightedChoice<T>(values:readonly T[],weights:readonly number[],rng:()=>number):T|undefined{
 const total=weights.reduce((a,b)=>a+b,0)
 if(!total)return
 let roll=rng()*total
 return values.find((_,i)=>(roll-=weights[i])<0)
}
const pick=<T>(values:readonly T[],rng:()=>number)=>values[Math.floor(rng()*values.length)]
const integer=(lo:number,hi:number,rng:()=>number)=>lo+Math.floor(rng()*(hi-lo+1))

type ReserveRoll={kit:Kit;off?:string;shared:Inventory;forceOff?:boolean}
export function generateEnemyEquipment(config:Spawn,id:string,seed:number,reserve?:ReserveRoll){
 if(config.species!=='Goblin'&&config.species!=='Orc')return
 const choices=mainWeapons[config.profile],rank=ranks.indexOf(config.rank),level=config.level
 if(!choices||rank<0||!Number.isInteger(level)||level<1||level>40)return
 const rng=equipmentRandom(seed)
 let kit=reserve?.kit??pick(choices,rng)
 const main=kit==='spellbook'?'wand':weaponKeys[kit]??kit, role=config.profile, mandatory=role==='Defender'
 const inv:Inventory={level,items:[],positions:Array(bagSize+slots.length).fill(null),motion:'slash',heavy:'heavy'}
 const matIds=Object.keys(materials) as Material[]
 const matRow=materialOdds[[7,15,23,29,35,39,40].findIndex(max=>level<=max)]
 let legendary=reserve?.shared.items.filter(item=>item.rarity==='LEGENDARY').length??0
 const shared=reserve?.shared.items.filter(item=>item!==instance(reserve.shared,mainSlot)&&item!==instance(reserve.shared,offSlot))??[]
 for(const [i,slot] of ordered.entries()){
  if(reserve&&i>1)break
  if(reserve&&i===1&&!reserve.off)continue
  if(i!==0&&!(i===1&&(mandatory||reserve?.forceOff))&&rng()*100>=slotOdds[rank][i])continue
  const candidates=rows[i].filter(([key,d])=>{
   if((d.requiredLevel??1)>level||[...shared,...inv.items].some(held=>held.definition===key&&d.setId))return false
   if(i===0)return baseKey(key)===main
   if(i!==1)return true
   if(!compatibleOff(main,d))return false
   const off=baseKey(key)
   if(reserve)return off===reserve.off
   if(main==='bow'||main==='crossbow')return d.quiverFor===main
   if(role==='Brawler'||d.quiverFor)return false
   if(role==='Defender')return off==='shield'||off==='big_shield'
   if(role==='Warrior'||role==='Knight')return off==='shield'
   if(role==='Mage'||role==='Shaman')return off==='orb'||off==='spellbook'
   return true
  })
  const normal=candidates.filter(([,d])=>!d.setId&&!d.fixedRarity&&matIds.some((m,j)=>matRow[j]>0&&(!d.requiredLevel||d.requiredLevel>=materials[m].min&&d.requiredLevel<=materials[m].max)))
  const sets=candidates.filter(([,d])=>d.setId)
  const odds=rarityOdds[rank].map((w,j)=>j===4?(sets.length?w:0):normal.length&&(j!==3||legendary<maxLegendary[rank])?w:0)
  let rarity:Rarity|undefined=weightedChoice(rarityIds,odds,rng)
  let chosen=rarity==='SET'?pick(sets,rng):undefined
  if(chosen){
   const set=chosen[1].setId!
   const count=[...shared,...inv.items].filter(item=>Number(item.set?.id)===set).length+1
   const size=definitions.filter(([,d])=>d.setId===set).length
   if(rng()>=setOdds[count-1]*(count===size?completion(size):1)){
    chosen=undefined
    odds[4]=0
    rarity=weightedChoice(rarityIds,odds,rng)
   }
  }
  chosen??=rarity?pick(normal,rng):undefined
  if(!chosen||!rarity){
   if(i===0||i===1&&(mandatory||reserve?.forceOff))return
   continue
  }
  const [key,d]=chosen
  const material=d.setId?undefined:weightedChoice(matIds,matRow.map((weight,j)=>{
   const m=materials[matIds[j]]
   return !d.requiredLevel||d.requiredLevel>=m.min&&d.requiredLevel<=m.max?weight:0
  }),rng)
  const m=material&&materials[material]
  const options=m?{rarity,material,grade:pick(m.grades,rng),requiredLevel:d.requiredLevel??integer(m.min,Math.min(m.max,level),rng)}:{rarity}
  const item=createInstance(id+'-'+i,key,d,options,rng)
  if(item.maxDurability!==null){
   const [lo,hi]=durability[rank],max=item.maxDurability
   item.durability=integer(Math.ceil(max*lo/100),Math.floor(max*hi/100),rng)
  }
  if(rarity==='LEGENDARY')legendary++
  inv.items.push(item)
  inv.positions[bagSize+slots.indexOf(slot)]=item.id
 }
 const offKey=baseKey(inv.items.find(item=>item.id===inv.positions[offSlot])?.definition??'')
 if(kit==='wand'&&offKey==='spellbook')kit='spellbook'
 return {inv,kit,seed:seed>>>0}
}

const reservePairs:Record<string,[Kit,Kit]> = {
 Warrior:['sword','spear'],Defender:['hammer','sword'],Berserker:['heavy','axe'],
 Knight:['greatsword','sword'],Spearman:['spear','sword'],Rogue:['dagger','shuriken'],
 Assassin:['dual','shuriken'],Brawler:['cestus','fist'],Archer:['bow','dagger'],Marksman:['crossbow','sword'],
 Mage:['staff','wand'],Shaman:['staff1','wand'],
}
export const reserveOdds=[0,0,.3,.6,.9]

export function generateEnemyReserve(config:Spawn,id:string,primary:NonNullable<ReturnType<typeof generateEnemyEquipment>>,force=false){
 const odds=reserveOdds[(config.tier??2)-1]??0
 const pair=reservePairs[config.profile]
 if(!odds||!pair)return
 const rng=equipmentRandom(primary.seed^0x3e479daf)
 if(!force&&rng()>=odds)return
 const kit=force&&config.profile==='Berserker'?(primary.kit==='heavy'?'smash':'heavy'):pair[0]===primary.kit?pair[1]:pair[0]
 const off=config.profile==='Defender'?(kit==='sword'?'shield':'big_shield'):
  config.profile==='Shaman'?(kit==='wand'?'shield':'spellbook'):
  kit==='bow'?'arrow_quiver':kit==='crossbow'?'bolt_quiver':kit==='wand'?'orb':kit==='sword'?'shield':undefined
 const seed=Math.floor(rng()*4294967296)
 if(kit==='fist'){
  const inv:Inventory={...primary.inv,items:[],positions:primary.inv.positions.map(()=>null)}
  return {inv,kit,seed}
 }
 return generateEnemyEquipment(config,id,seed,{kit,off,forceOff:force&&!!off,shared:primary.inv})
}

export function activeEquipment(shared:Inventory,hands:Inventory):Inventory{
 const fixed=shared.items.filter(item=>item!==instance(shared,mainSlot)&&item!==instance(shared,offSlot))
 const positions=shared.positions.slice()
 positions[mainSlot]=hands.positions[mainSlot]
 positions[offSlot]=hands.positions[offSlot]
 return {...shared,positions,items:[...fixed,...hands.items.filter(item=>item.id===positions[mainSlot]||item.id===positions[offSlot])]}
}
export const awarenessOdds=[0,.3,.6,.85,1]
type Generated=NonNullable<ReturnType<typeof generateEnemyEquipment>>
const weaponKey=(kit:Kit)=>kit==='spellbook'?'wand':weaponKeys[kit]??kit

export function enemyCarriedWeight(primary:Inventory,reserve:Inventory|undefined,stats:ReturnType<typeof enemyStats>){
 // CT05 affects the physical item itself. Reserve traits otherwise provide no combat bonuses.
 const total=weights(primary,stats).total+(reserve?weights(reserve,stats).total:0)
 return Math.round(total*1000)/1000
}

export function overweightPenalty(ratio:number){
 if(ratio>2)return {move:.4,regen:.5,dodge:0,run:false}
 if(ratio>1.5)return {move:.6,regen:.6,dodge:0,run:true}
 if(ratio>1.2)return {move:.75,regen:.75,dodge:1.3,run:true}
 if(ratio>1)return {move:.9,regen:.9,dodge:1.15,run:true}
 return {move:1,regen:1,dodge:1,run:true}
}

export function correctEnemyLoad(config:Spawn,primary:Generated,reserve?:Generated){
 const natural=enemyStats(config.species,config.profile,config.level,config.rank)
 const measure=()=>{
  const stats=equippedEnemyStats(natural,primary.inv)
  return enemyCarriedWeight(primary.inv,reserve?.inv,stats)/stats.carryWeight
 }
 const before=measure()
 let after=before,attempts=0
 const recognized=before>1&&equipmentRandom(primary.seed^0x31ec88b9)()<(awarenessOdds[(config.tier??2)-1]??0)
 const replacements:string[]=[]
 if(recognized){
  const examined=new Set<string>()
  while(attempts<3&&after>1){
   // The historical simulation tries secondary hands before primary weapons.
   const candidates=[reserve,primary].flatMap(loadout=>{
    if(!loadout)return []
    const main=instance(loadout.inv,mainSlot),off=instance(loadout.inv,offSlot)
    const other=loadout===primary?reserve:primary
    const possibilities:{slot:number;key:string;kit:Kit}[]=[]
    if(off&&baseKey(off.definition)==='big_shield')possibilities.push({slot:offSlot,key:'shield',kit:loadout.kit})
    const choices=loadout===primary?mainWeapons[config.profile]??[]:reservePairs[config.profile]??[]
    if(main&&config.profile!=='Berserker'&&config.profile!=='Mage'&&config.profile!=='Shaman'){
     for(const kit of choices){
      const key=weaponKey(kit)
      if(key==='fist'||other&&weaponKey(other.kit)===key||off&&!compatibleOff(key,catalog[off.definition]))continue
      possibilities.push({slot:mainSlot,key,kit})
     }
    }
    return possibilities.flatMap(choice=>{
     const item=instance(loadout.inv,choice.slot)
     const d=catalog[choice.key]
     if(!item||!d||item.rarity==='LEGENDARY'||item.rarity==='SET'||item.rarity==='RUNES'||
      d.weight>=catalog[item.definition].weight||(d.requiredLevel??1)>item.requiredLevel||
      !item.properties.every(p=>eligible(d,item.rarity,p.id)))return []
     const tag=item.id+'/'+choice.key
     if(examined.has(tag))return []
     return [{...choice,loadout,item,tag,saving:catalog[item.definition].weight-d.weight}]
    })
   }).sort((a,b)=>Number(b.slot===offSlot)-Number(a.slot===offSlot)||b.saving-a.saving)
   const candidate=candidates[0]
   if(!candidate)break
   const {loadout,item,key,kit,tag}=candidate
   attempts++;examined.add(tag)
   const previous=item.definition,oldKit=loadout.kit
   item.definition=key;loadout.kit=kit
   const ratio=measure()
   if(ratio<after){
    after=ratio
    replacements.push((loadout===primary?'Primary ':'Reserve ')+previous+' → '+key)
   }else{
    item.definition=previous;loadout.kit=oldKit
   }
  }
 }
 return {before,after,recognized,attempts,replacements}
}