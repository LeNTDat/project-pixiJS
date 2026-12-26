import {effectiveAttributes} from './equipmentData.ts'
import {bonuses,type Inventory} from './inventory.ts'
import growth from '../assets/enemies/growth.json' with {type:'json'}
import {derive,clamp} from './rules.ts'
import {elements,type Channel,type ElementId} from './elements.ts'
import type {Weapon} from './arsenal.ts'

export const species=['Slime','Goblin','Orc','Dragon'] as const
export type Species=typeof species[number]
export const ranks=['Normal','Veteran','Elite','Champion','Mini Boss','Boss'] as const
export type Rank=typeof ranks[number]
export const colors=['Green','Blue','Red','Yellow','Purple','Orange','Cyan','White','Pink','Black']
export const classes=['Warrior','Defender','Archer','Berserker','Knight','Spearman','Rogue','Assassin','Brawler','Marksman','Mage','Shaman']
export type Kit='fist'|'sword'|'bow'|'heavy'|'smash'|'natural'|'axe'|'hammer'|'mace'|'greatsword'|'spear'|'polearm'|'dagger'|'shuriken'|'dual'|'cestus'|'crossbow'|'wand'|'spellbook'|'staff1'|'staff'
export type Spawn={species:Species,profile:string,level:number,rank:Rank,kit:Kit,tier?:number,groupId?:string,equipmentSeed?:number,reserve?:boolean,forceReserve?:boolean,element?:ElementId,modifiers?:readonly string[]}
export function kits(s:Species,p:string):Kit[]{
 if(s==='Slime'||s==='Dragon')return ['natural']
 const loadouts:Record<string,Kit[]>={
  Warrior:['sword','hammer','axe'],Defender:['sword','mace'], Archer:['bow'],
  Berserker:['heavy','smash','greatsword'], Knight:['sword','greatsword'],
  Spearman:['spear','polearm'],Rogue:['dagger','shuriken'],Assassin:['dagger','dual'],
  Brawler:['cestus'],Marksman:['crossbow'],Mage:['wand','spellbook','staff'],
  Shaman:['staff1','staff','spellbook']
 }
 return loadouts[p]??[]
}
export const base={
 Slime:[4,3,3,3,3,2,50,8],Goblin:[6,6,13,12,7,4,100,14],
 Orc:[15,16,6,6,4,4,150,10],Dragon:[25,25,12,12,20,6,300,18]
}
// HP, MP, stamina, damage, armor, stagger and guard break (ms)
const factors=[
 [1,1,1,1,1,1200,1800],[1.3,1.1,1.1,1.1,1.1,1100,1650],
 [2,1.25,1.2,1.25,1.25,1000,1500],[3.5,1.5,1.4,1.4,1.35,900,1350],
 [7,2,1.75,1.6,1.5,800,1200],[15,3,2,1.8,1.75,600,1000]
]
const element:Record<string,ElementId>={
 Blue:'water',Red:'fire',Yellow:'electric',Purple:'earth',Orange:'earth',Cyan:'ice',White:'wind',
 'Fire Dragon':'fire','Sea Dragon':'water','Frost Dragon':'ice','Wind Dragon':'wind','Storm Dragon':'electric','Earth Dragon':'earth'
}
const counter={earth:'fire',fire:'water',water:'ice',ice:'wind',wind:'electric',electric:'earth'} as const
export function enemyStats(s:Species,p:string,level:number,rank:Rank){
 const w=growth[p as keyof typeof growth],b=base[s]
 if(!w||!Number.isInteger(level)||level<1||level>40||!ranks.includes(rank)||
   colors.includes(p)!==(s==='Slime')||p.endsWith(' Dragon')!==(s==='Dragon'))throw Error('Invalid enemy profile')
 const a=[0,0,0,0,0]
 for(let k=1;k<=(level-1)*b[5];k++){
   let best=0
   for(let i=1;i<5;i++)if(k*w[i]-100*a[i]>k*w[best]-100*a[best])best=i
   a[best]++
 }
 const [CON,STR,AGI,DEX,INT]=a.map((n,i)=>n+b[i])
 const attributes={CON,STR,AGI,DEX,INT}
 const stats=derive(attributes)
 const [h,m,st,damage,armor,stagger,guardBreak]=factors[ranks.indexOf(rank)]
 const res=stats.res,el=element[p]
 if(s==='Goblin')Object.assign(res,{earth:10,fire:-10,wind:10})
 if(s==='Orc')Object.assign(res,{earth:15,fire:10,ice:-10,electric:-10})
 if(el){res[el]=s==='Dragon'?70:50;res[counter[el]]=s==='Dragon'?-25:-30}
 return {...stats,attributes,damage,stagger,guardBreak,type:(el??'physical') as Channel,
  maxHealth:Math.round(stats.maxHealth*h),maxMana:Math.round(stats.maxMana*m),
  physicalDefense:stats.physicalDefense*armor,regen:b[7],maxStamina:Math.round((b[6]+1.5*a[0]+.5*a[2])*st)}
}
export const pressure:Record<Weapon,number>={
 dagger:3,dual_dagger:3,fist:4,cestus:7,melee_1h:8,axe:10,mace:12,hammer:14,
 spear:8,polearm:12,melee_2h:18,great_axe:22,great_hammer:30,bow:4,crossbow:8,shuriken:2,wand:3,staff_1h:5,staff:10
}
export const resist=(raw:number,r:number)=>raw*(1-clamp(r,-75,85)/100)
export function overflow(stamina:number,cost:number){
 return {remaining:Math.max(0,stamina-cost),ratio:cost?Math.max(0,cost-stamina)/cost:0,broken:cost>0&&cost>=stamina}
}

export function equippedEnemyStats(natural:ReturnType<typeof enemyStats>,inv:Inventory,bonus=bonuses(inv)){
 const m=bonus.mods
 const before=derive(natural.attributes)
 const after=derive(natural.attributes,undefined,{...bonus,weapon:undefined})
 const res={...natural.res},extra={...after.extra}
 for(const key of elements){
  res[key]+=(bonus.resistances[key]??0)
  if(m[key])extra[key]=m[key]
 }
 return {...natural,...after,attributes:effectiveAttributes(natural.attributes,m),res,extra,
  maxHealth:Math.max(1,after.maxHealth+(natural.maxHealth-before.maxHealth)*(m.S1>=8?1.25:1)*(m.S3>=4?1.2:1)*(m.S6>=2?1.15:1)),
  maxMana:Math.max(0,after.maxMana+(natural.maxMana-before.maxMana)*(m.S2>=4?1.25:1)),
  maxStamina:Math.max(0,Math.round(natural.maxStamina+(m.stamina??0))),
  physicalDefense:after.physicalDefense+(natural.physicalDefense-before.physicalDefense)*(m.S3>=2?1.15:1),
  regen:natural.regen*(1+(m.stRegen??0)/100),
 }
}