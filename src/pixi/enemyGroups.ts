import type {Enemy} from './enemies.ts'

export const groupTuning={
 radius:280, homeRadius:260, holdMs:850, regroup:96, missMemoryMs:2200,
 lowStamina:.27, lowMana:.24, coverGap:32, flankCrowd:2,
}

export const groupRoles:Record<string,string>={
 Warrior:'Frontline',Defender:'Protector',Berserker:'Pressure',Knight:'Flex',
 Spearman:'Reach',Rogue:'Flanker',Assassin:'Ambusher',Brawler:'Close pressure',
 Archer:'Ranged',Marksman:'Firing lane',Mage:'Magic backline',Shaman:'Support',
}

export type GroupTactic={id:string;role:string;reason:string;offset?:number;protect?:number;until:number;recover?:boolean}

export function groupId(e:Enemy){
 return e.config.species==='Dragon'?undefined:e.config.species+'/'+(e.config.groupId??'local')
}
export function related(a:Enemy,b:Enemy){
 return a.config.species!=='Dragon'&&a.config.species===b.config.species&&a.config.groupId===b.config.groupId&&
  (a.config.groupId!==undefined||Math.abs(a.home-b.home)<=groupTuning.homeRadius)
}
export function nearby(e:Enemy,list:readonly Enemy[]){
 return list.filter(other=>other!==e&&other.alive&&other.ready&&related(e,other)&&
  Math.abs(other.x-e.x)<=groupTuning.radius)
}
const fragile=(e:Enemy)=>!!e.magicCost||e.weapon==='bow'||e.weapon==='crossbow'||e.config.profile==='Shaman'
const spacing=(a:Enemy,b:Enemy)=>a.radius+b.radius+4
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n))

// Only queried after a valid individual observation. Never grants a target or
// substitutes for the existing decision, defense, skill or pursuit checks.
export function groupPlan(e:Enemy,list:readonly Enemy[],now:number,bound:number,reach:number,ranged:boolean):GroupTactic|undefined{
 const id=groupId(e),x=e.brain.lastX
 if(!id||!e.target||e.tier<2||x===undefined)return
 const allies=nearby(e,list)
 if(!allies.length)return
 const role=e.config.species==='Slime'?'Natural spacing':groupRoles[e.config.profile]??'Frontline'
 const social=e.tier>=3&&e.config.species!=='Slime'
 const lock=e.tactic
 if(lock&&now<lock.until&&lock.offset!==undefined&&Math.abs(x+lock.offset)<=bound&&
    (lock.protect===undefined||allies.some(a=>a.id===lock.protect)))return lock
 const side=Math.sign(e.x-x)||-e.facing
 const fit=(offset:number)=>Math.abs(offset)>8&&Math.abs(x+offset)<=bound
 const plan=(reason:string,offset?:number,protect?:number,recover?:boolean):GroupTactic=>
  ({id,role,reason,offset:offset!==undefined&&fit(offset)?offset:undefined,protect,until:now+groupTuning.holdMs,recover})
 const outer=Math.max(14,reach-(ranged?14:2))
 const inner=ranged?Math.min(outer,e.magicCost?90:145):Math.min(outer,e.radius+9)
 const preferred=ranged?outer:role==='Reach'?outer:role==='Close pressure'?inner:clamp((outer+inner)/2,inner,outer)
 const same=allies.filter(a=>(Math.sign(a.x-x)||side)===side&&a.target)
 const far=allies.filter(a=>a.target).length-same.length
 if(social){
  const cover=(role==='Protector'||role==='Flex'&&e.tier>=4)&&allies.find(a=>fragile(a)&&Math.abs(a.x-x)>28&&Math.abs(a.x-x)<reach+145)
  if(cover){
   const gap=cover.x-x
   const partners=allies.filter(a=>a.tactic?.protect===cover.id&&a.id<e.id).length
   const offset=Math.sign(gap)*clamp(Math.abs(gap)-groupTuning.coverGap-partners*18,inner,Math.max(outer,Math.abs(gap)-12))
   if(fit(offset))return plan('Screen vulnerable ally',offset,cover.id)
  }
  const partner=allies.some(a=>a.target&&!fragile(a)&&(a.attacking||a.skill))
  const tired=e.stamina<e.stats.maxStamina*groupTuning.lowStamina||!!e.magicCost&&e.mp<e.stats.maxMana*groupTuning.lowMana
  if(e.tier>=4&&partner&&tired&&fit(side*(outer+30)))return plan('Recover while ally pressures',side*(outer+30),undefined,true)
  const checked=e.tier===5&&(e.brain.repeated('guard')||e.brain.repeated('roll')||
   now-e.brain.lastMiss<groupTuning.missMemoryMs&&allies.some(a=>now-a.brain.lastMiss<groupTuning.missMemoryMs))
  const flank=role==='Flanker'||role==='Ambusher'||same.length>=groupTuning.flankCrowd||checked
  if((flank&&e.tier>=4||role==='Ambusher'&&e.tier===3)&&!ranged&&same.length>far&&Math.abs(e.x-x)<groupTuning.regroup&&fit(-side*preferred))
   return plan(checked?'Change side after observed defense or misses':e.config.species==='Goblin'?'Opportunistic flank':'Support the exposed flank',-side*preferred)
  if(ranged){
   const lanes=[preferred,preferred-24,preferred-48,inner].map(distance=>side*Math.max(inner,distance)).filter(fit)
   const peers=same.filter(fragile)
   const room=(offset:number)=>{
    let score=0
    for(const ally of peers){
     const occupied=Math.min(spacing(e,ally),Math.abs(offset-(ally.tactic?.offset??(ally.x-x))))
     score+=occupied/spacing(e,ally)
    }
    return score-Math.abs(offset-side*preferred)/160
   }
   lanes.sort((a,b)=>room(b)-room(a))
   return plan(role==='Support'?'Stay behind frontline and seek support':'Maintain backline firing distance',lanes[0])
  }
 }
 // Same-side spacing is the only group positioning at Tier 2 and for Slimes.
 const crowded=same.some(a=>Math.abs(e.x-a.x)<spacing(a,e))
 // Let the stock slot scorer resolve overlaps and crossovers. A facing-side
 // reservation for each frontline actor would bring back single-sided queues.
 return plan(crowded?'Spread using encounter spacing':social?'Hold frontline pressure':'Maintain independent range')
}

export function supportPriority(e:Enemy,id:string){
 if(!e.tactic)return 0
 if(id==='defender.protective_stance'&&e.tactic.protect!==undefined)return 30
 if(e.config.profile==='Shaman')return id==='shaman.healing'?40:id==='shaman.empower'?18:0
 return 0
}

