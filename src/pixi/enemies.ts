import {arenaTools} from './arenaMode.ts'
import {swallowedLoot,type RewardInput,type StoredLoot} from './rewards.ts'
import type {ItemInstance} from './equipmentData.ts'
import {enemyModifierStats,enemyPowers,usableEnemyModifiers,type EffectTarget} from './enemyPowers.ts'
import type {Echo,PowerState} from './powers.ts'
import {gameplayDefaults} from './balance.ts'
import {activeEquipment,correctEnemyLoad,enemyCarriedWeight,generateEnemyEquipment,generateEnemyReserve,overweightPenalty} from './enemyEquipment.ts'
import {applyWear,baseKey,instance,mainSlot,offSlot,bagSize,bonuses,repairItem,type WearEvent} from './inventory.ts'
import {groupPlan,groupId,nearby,related,supportPriority,type GroupTactic} from './enemyGroups.ts'
import {dragonSkills,slimeSkills,naturalPressure,type NaturalSkill} from './enemyNaturalSkills.ts'
export {naturalPressure} from './enemyNaturalSkills.ts'
import {spells} from './elements.ts'
import equipmentKits from '../assets/enemies/equipmentKits.json' with {type:'json'}
import skillKits from '../assets/enemies/skillKits.json' with {type:'json'}
import {humanoidSkills,liveSkills,skillController,skillContact,skillFrame,skillTravelFacing,targetKind,type HumanoidSkill} from './enemyHumanoidSkills.ts'
import {Brain,tiers,tuning} from './enemyAI.ts'
import data from '../assets/enemies/clips.json' with {type:'json'}
import {enemyStats,equippedEnemyStats,kits,colors,classes,pressure,resist,overflow,type Spawn} from './enemyStats.ts'
import {Effects} from './status.ts'
import {elements,type Channels,type ElementId} from './elements.ts'
import {profiles,weighted,guards,type Weapon} from './arsenal.ts'
import {clamp,dodging,sweptBlade,type Attack,type Box,type Blade} from './rules.ts'
import type {Fighter,Projectile} from './encounter.ts'

type Pose={bounds:number[],bodyRoot:number[],head?:number[],mouth?:number[],tail?:number[],chest?:number[],weaponGrip?:number[],suggestedCircle?:number[],projectileOrigin?:number[]}
type Clip={ms:number[],totalMs:number,loop:boolean,poses:Pose[],active?:number[][],groundImpact?:number,projectileRelease?:number,guardActivation?:number,hold?:number[],sheets:{file:string,first:number,count:number}[]}
type Atlas={basic?:string,weapon?:Weapon,off?:string,anchor:number[],width:number,height:number,states:Record<string,Clip>}
const atlases:Record<string,Atlas>={...data,...skillKits as unknown as Record<string,Atlas>,...equipmentKits as unknown as Record<string,Atlas>}
export const weapons={sword:'melee_1h',heavy:'great_axe',smash:'great_hammer',bow:'bow'} as const
const attacks:Record<string,string>={sword:'attack_slash',heavy:'attack_heavy',smash:'ground_smash',bow:'attack_bow'}
const height={Slime:36,Goblin:62,Orc:111,Dragon:223}
export type Strike={source:Enemy,action:string,x:number,y:number,raw:number,cost:number,ranged:boolean,humanoid?:boolean,element?:ElementId,skill?:{angle:number,range:number,hit:Set<'player'|'dummy'>,explosive?:boolean,last?:boolean}}
export type Death=RewardInput&{id:number;developer:boolean;playerAttributed:boolean}
const overlap=(a:Box,b:Box)=>a.x<=b.x+b.w&&a.x+a.w>=b.x&&a.y<=b.y+b.h&&a.y+a.h>=b.y
export const switchTiming={duration:500,commit:250,holsterStart:125,holsterEnd:375,cooldown:5000,stable:450,close:58,far:98}
export class Enemy{
 readonly id:number
 skills:ReturnType<typeof skillController>
 skill?:{definition:HumanoidSkill,started:number,elapsed:number,hit:Set<number>,released:boolean,aimX:number,aimY:number,ally?:Enemy,powerReleased?:boolean}
 disabledSkills=new Set<string>()
 skillDecision?:{id:string,score?:number,reason:string}
 protectedUntil=0
 get skillClip(){return this.skill?.definition.clips[this.config.species.toLowerCase()]}
 cancelSkill(){this.skills.cancel();this.skill=undefined}

 brain:Brain
 tactic?:GroupTactic
 dodgeTime=-1
 dodgeDelay=0
 dodgeDir=0
 perfectAttempt=true
 get tier(){return this.config.tier??2}
 changeTier(tier:number){
  if(!Number.isInteger(tier)||!tiers[tier-1])throw Error('Invalid AI tier')
  this.config.tier=tier
  this.resetBehavior()
 }
 resetBehavior(){
  this.brain.dispose()
  this.brain=new Brain(this.id)
  this.tactic=undefined
  this.releaseSlot()
  this.target=false
  this.homeward=false
 }
 readonly config:Spawn
 readonly home:number
 private visual:ReturnType<Enemy["visualLoadout"]>
 get guardVisual(){
  if(this.visual.atlas.states.guard||!this.shield)return this.visual
  // Reuse the species' authored shield stance. The compositor still draws
  // the actual equipped weapon and shield on that pose.
  return this.visualLoadout(this.offhand==='big_shield'?'hammer':'sword',this.equipment?.inv)
 }
 get atlas(){return (this.action==='guard'?this.guardVisual:this.visual).atlas}
 get key(){return (this.action==='guard'?this.guardVisual:this.visual).key}
 readonly naturalStats:ReturnType<typeof enemyStats>
 stats:ReturnType<typeof enemyStats>
 equipment:ReturnType<typeof generateEnemyEquipment>
 loadRecognition?:ReturnType<typeof correctEnemyLoad>
 loadPenalty=overweightPenalty(0)
 wearHistory:{id:string;definition:string;event:string;before:number;after:number;at:number}[]=[]
 destroyedEquipment:{id:string;definition:string;at:number}[]=[]
 private readonly consumedWear=new WeakMap<object,Set<WearEvent>>()
 private rebindSkills=false
 private repairQueue=new Map<ItemInstance,number>()
 queueRepair(ms:number){
  const inv=this.equipment?.inv
  if(!inv||!this.gearBonus||ms<=0||!Object.keys(this.gearBonus.pieces).length)return
  for(const item of inv.items)if(item.set&&item.durability!==null&&item.durability>0&&
   item.durability<item.maxDurability!&&inv.positions.indexOf(item.id)>=bagSize){
   this.repairQueue.set(item,(this.repairQueue.get(item)??0)+ms)
  }
 }
 finishRepairs(){
  if(this.alive)for(const [item,ms] of this.repairQueue){
   if(!item.durability||!(this.primary?.inv.items.includes(item)||this.reserve?.inv.items.includes(item)))continue
   const repaired=repairItem(item,ms)
   item.durability=repaired.durability
   item.repairMs=repaired.repairMs
  }
  this.repairQueue.clear()
 }
 actionWear:object={}
 readonly primary:ReturnType<typeof generateEnemyEquipment>
 readonly reserve:ReturnType<typeof generateEnemyReserve>
 activeLoadout:0|1=0
 switchUntil=0
 switchReason=""
 switchStarted?:number
 switchCommitted=false
 switchCandidateSince?:number
 switchCandidateReason=""
 private readonly weaponCooldowns=new Map<string,number>()
 power?:PowerState
 effectRevision=0
 confirmedHits=0
 equipmentHistory:{time:number;event:string}[]=[]
 recordEquipment(event:string){
  this.equipmentHistory.push({time:this.now,event})
  if(this.equipmentHistory.length>16)this.equipmentHistory.shift()
 }
 gearBonus?:ReturnType<typeof bonuses>
 readonly effects=new Effects()
 readonly developer:boolean
 x:number
 vx=0
 actualVx=0
 correction=0
 slot=0
 range=0
 settled=false
 stuckMs=0
 startX=0
 get radius(){return this.config.species==='Orc'?23:this.config.species==='Goblin'?14:this.tall*.5}
 releaseSlot(){this.slot=0;this.settled=false;this.range=0;this.stuckMs=0}
 facing=1
 hp:number
 mp:number
 stamina:number
 state='Idle'
 action='idle'
 frame=0
 elapsed=0
 cooldown=0
 lock=0
 immunity=0
 regenDelay=0
 hpDelay=0
 reactionDelay=0
 healDelay=0
 cast=0
 healing?:Enemy
 target=false
 hit=false
 guardDelay=0
 cycle=0
 storedLoot?:StoredLoot
 playerStatusSource=false
 naturalCast?:NaturalSkill
 naturalCooldown=0
 naturalReason=''
 tickAt=0
 ready=true
 removed=false
 lastHit=-Infinity
 lastAttack=-Infinity
 patrol=1
 homeward=false
 push=0
 constructor(id:number,c:Spawn,x:number,developer=false){
  this.config={...c,tier:c.tier??2}
  this.developer=developer
  this.id=id
  this.brain=new Brain(id)
  if(!Number.isInteger(this.tier)||!tiers[this.tier-1])throw Error('Invalid AI tier')
  this.x=this.home=x
  this.naturalStats=enemyStats(c.species,c.profile,c.level,c.rank)
  const owner=c.equipmentSeed===undefined?undefined:crypto.randomUUID()
  this.primary=owner===undefined?undefined:generateEnemyEquipment(c,owner,c.equipmentSeed!)
  this.equipment=this.primary
  this.reserve=c.reserve!==false&&owner&&this.primary?generateEnemyReserve(this.config,owner+"-reserve",this.primary,c.forceReserve):undefined
  if(this.primary)this.loadRecognition=correctEnemyLoad(this.config,this.primary,this.reserve)
  if(this.equipment)this.config.kit=this.equipment.kit
  this.gearBonus=this.equipment&&bonuses(this.equipment.inv)
  this.stats=this.equipment?equippedEnemyStats(this.naturalStats,this.equipment.inv,this.gearBonus):this.naturalStats
  if(this.config.modifiers?.length)this.stats=enemyModifierStats(this,this.stats)
  const human=c.species==='Goblin'||c.species==='Orc'
  if(!this.equipment&&!kits(c.species,c.profile).includes(c.kit)||human&&!classes.includes(c.profile)||c.species==='Dragon'&&(!developer||c.profile!=='Fire Dragon'))throw Error('Unavailable enemy artwork')
  this.visual=this.visualLoadout(this.config.kit,this.equipment?.inv)
  this.skills=this.createSkills()
  this.hp=this.stats.maxHealth
  this.mp=this.stats.maxMana
  this.stamina=this.stats.maxStamina
  this.updateLoad()
 }
 visualLoadout(kit:Spawn['kit']|'holster',inv?:NonNullable<Enemy['equipment']>['inv']){
  const species=this.config.species.toLowerCase()
  const human=species==='goblin'||species==='orc'
  let key=human?species+'-'+(kit==='fist'?'holster':kit):species
  if(human&&inv){
   const item=instance(inv,offSlot)
   const suffix=item?baseKey(item.definition):'empty'
   if(atlases[key+'-'+suffix])key+='-'+suffix
  }
  const atlas=atlases[key]
  if(species==='slime')key=this.config.profile.toLowerCase()
  return {atlas,key,weapon:kit==='fist'?'fist' as const:atlas.weapon??weapons[kit as keyof typeof weapons]}
 }
 private createSkills(){
  return skillController(this.config.profile,this.weapon??'',this.config.species.toLowerCase(),this.offhand,this.weaponCooldowns)
 }
 refreshEquipment(){
  this.effectRevision++
  if(!this.equipment)return
  this.gearBonus=bonuses(this.equipment.inv)
  this.stats=enemyModifierStats(this,equippedEnemyStats(this.naturalStats,this.equipment.inv,this.gearBonus))
  this.hp=Math.min(this.hp,this.stats.maxHealth)
  this.mp=Math.min(this.mp,this.stats.maxMana)
  this.stamina=Math.min(this.stamina,this.stats.maxStamina)
  this.power?.sync(usableEnemyModifiers(this.gearBonus.mods))
  this.updateLoad()
  if(this.developer&&!this.busy){
   const visual=this.visualLoadout(this.config.kit,this.equipment.inv)
   if(visual.key!==this.visual.key){
    this.visual=visual
    this.skills=this.createSkills()
   }
  }
 }
 get carriedWeight(){return this.primary?enemyCarriedWeight(this.primary.inv,this.reserve?.inv,this.stats):0}
 get loadRatio(){return this.carriedWeight/this.stats.carryWeight}
 private updateLoad(){this.loadPenalty=overweightPenalty(this.loadRatio)}
 get alternate(){return this.activeLoadout===0?this.reserve:this.primary}
 get canSwitchEquipment(){
  const next=this.alternate
  if(!next)return false
  const main=instance(next.inv,mainSlot)
  const off=instance(next.inv,offSlot)
  if(this.config.profile==="Defender"&&(!off||!["shield","big_shield"].includes(baseKey(off.definition))))return false
  return next.kit==='fist'||!!main&&main.durability!==0
 }
 wear(event:WearEvent,token?:object){
  const inv=this.equipment?.inv
  if(!inv)return false
  if(token&&this.consumedWear.get(token)?.has(event))return false
  const worn=applyWear(inv,event)
  if(worn===inv)return false
  const updated=worn.items.find((item,i)=>item!==inv.items[i])
  if(!updated||updated.durability===null)return false
  if(token){
   const events=this.consumedWear.get(token)??new Set<WearEvent>()
   events.add(event)
   this.consumedWear.set(token,events)
  }
  return this.setDurability(updated.id,updated.durability,event)
 }
 setDurability(id:string,value:number,event:string){
  const inv=this.equipment?.inv
  const item=inv?.items.find(item=>item.id===id)??this.reserve?.inv.items.find(item=>item.id===id)??this.primary?.inv.items.find(item=>item.id===id)
  if(!item||item.unbreakable||item.rarity==='RUNES'||item.durability===null||item.maxDurability===null||!Number.isFinite(value))return false
  const before=item.durability
  const after=clamp(value,0,item.maxDurability)
  if(after===before)return false
  item.durability=after<=1e-9?0:after
  this.wearHistory.push({id,definition:item.definition,event,before,after:item.durability,at:this.now})
  if(this.wearHistory.length>32)this.wearHistory.shift()
  if(item.durability>0)return true
  const active=inv?.items.includes(item)
  const main=inv?.positions[mainSlot]===id,off=inv?.positions[offSlot]===id
  this.destroyedEquipment.push({id,definition:item.definition,at:this.now})
  for(const inventory of new Set([inv,this.primary?.inv,this.reserve?.inv])){
   if(!inventory)continue
   inventory.positions=inventory.positions.map(value=>value===id?null:value)
   inventory.items=inventory.items.filter(item=>item.id!==id)
  }
  if(main||off){
   const valid=this.createSkills()
   if(main||this.skill&&!valid.owns(this.skill.definition.id)){
    if(this.attacking)this.cooldown=Math.max(this.cooldown,this.clip.ms.slice(this.frame).reduce((sum,n)=>sum+n,0)-this.elapsed)
    this.cancelSkill()
    this.play('idle',main?'Disarmed':'Idle')
   }
   if(main&&this.config.profile==='Brawler'&&this.alive){
    this.config.kit='fist'
    this.visual=this.visualLoadout('fist')
   }
   if(off){
    this.guardedUntil=0
    if(this.action==='guard')this.play('idle','Idle')
   }
   if(this.skill)this.rebindSkills=true
   else this.skills=this.createSkills()
  }
  if(active)this.refreshEquipment()
  else this.updateLoad()
  return true
 }
 disposeEquipmentRuntime(){
  this.repairQueue.clear()
  this.cancelSwitch("Removed")
  this.effects.clear()
  this.effects.durationScale=()=>1
  this.power?.clearTarget()
  if(this.power){this.power.marks.length=0;this.power.nearby.length=0}
  this.power=undefined
  this.tactic=undefined
 }
 rebindAfterSkill(){if(this.rebindSkills&&!this.skill){this.skills=this.createSkills();this.rebindSkills=false}}
 get switching(){return this.switchStarted!==undefined}
 requestSwitch(reason:string){
  if(!this.alive||!this.canSwitchEquipment||this.tier<3||this.busy||this.exhausted||this.reactionDelay||
   !this.effects.canAttack||this.effects.rooted||this.now<this.switchUntil)return false
  this.switchStarted=this.now
  this.switchCommitted=false
  this.switchReason=reason
  this.vx=0
  this.play('idle','Switch Weapon')
  return true
 }
 cancelSwitch(reason:string){
  if(!this.switching)return
  this.switchStarted=undefined
  this.switchReason=reason
  this.switchUntil=Math.max(this.switchUntil,this.now+switchTiming.cooldown)
 }
 advanceSwitch(){
  if(this.switchStarted===undefined)return
  if(!this.alive||this.tier<3||!this.effects.canAttack||this.effects.rooted||this.lock||this.reactionDelay||this.exhausted){
   this.cancelSwitch('Interrupted')
   if(this.action==='idle')this.play('idle','Idle')
   return
  }
  if(!this.switchCommitted&&!this.canSwitchEquipment){
   this.switchStarted=undefined
   this.switchReason="Reserve weapon unavailable"
   this.play("idle","Idle")
   return
  }
  const elapsed=this.now-this.switchStarted
  if(!this.switchCommitted&&elapsed>=switchTiming.commit&&this.primary&&this.reserve){
   this.activeLoadout=this.activeLoadout===0?1:0
   this.effectRevision++
   const active=this.activeLoadout===0?this.primary:this.reserve
   this.equipment={...active,inv:activeEquipment(this.primary.inv,active.inv)}
   this.config.kit=active.kit
   this.gearBonus=bonuses(this.equipment.inv)
   this.stats=enemyModifierStats(this,equippedEnemyStats(this.naturalStats,this.equipment.inv,this.gearBonus))
   this.power?.sync(usableEnemyModifiers(this.gearBonus.mods))
   this.hp=Math.min(this.hp,this.stats.maxHealth)
   this.mp=Math.min(this.mp,this.stats.maxMana)
   this.stamina=Math.min(this.stamina,this.stats.maxStamina)
   this.updateLoad()
   this.visual=this.visualLoadout(this.config.kit,this.equipment.inv)
   this.elapsed=this.frame=0
   this.skills=this.createSkills()
   this.skillDecision=undefined
   this.releaseSlot()
   this.tactic=undefined
   this.brain.pending=undefined
   this.switchCommitted=true
   this.switchUntil=this.now+switchTiming.cooldown
   this.play('idle','Switch Weapon')
  }
  if(elapsed>=switchTiming.duration){
   this.switchStarted=undefined
   this.play('idle','Idle')
  }
 }
 tacticalSwitch(){
  if(!this.primary||!this.reserve||!this.target||this.brain.lastX===undefined||this.tier<3||this.now<this.switchUntil){
   this.switchCandidateSince=undefined
   return false
  }
  const alternate=this.activeLoadout===0?this.reserve:this.primary
  const weapon=this.visualLoadout(alternate.kit).weapon
  const current=this.weapon
  if(!weapon||!this.canSwitchEquipment)return false
  if(!current)return this.requestSwitch("Main weapon destroyed")
  const a=profiles[weapon],b=profiles[current],gap=Math.abs(this.brain.lastX-this.x)
  const cheaper=this.mp<a.cost?false:this.mp<b.cost&&a.cost<b.cost
  const shield=instance(alternate.inv,offSlot)
  const guard=shield&&['shield','big_shield'].includes(baseKey(shield.definition))
  const tired=this.stamina<this.stats.maxStamina*.35
  let reason=a.speed&&!b.speed&&gap>=switchTiming.far&&this.mp>=a.cost?'Target at range':
   !a.speed&&b.speed&&gap<=switchTiming.close?'Target closed in':''
  if(this.tier>=4&&!reason){
   if(cheaper)reason='Conserve Mana'
   else if(guard&&!this.shield&&gap<switchTiming.close&&!tired)reason='Defensive off-hand'
   else if(!a.speed&&!b.speed&&gap>switchTiming.close&&a.reach>b.reach+10)reason='Longer melee reach'
   else if(weapon==='fist'&&gap<switchTiming.close&&tired)reason='Close-quarters fallback'
   else if(a.cost&&b.cost&&gap>switchTiming.far&&a.base>b.base&&this.mp>=a.cost*3)reason='Long-range magic'
  }
  if(this.tier===5&&!reason&&(this.brain.repeated('guard')||this.brain.repeated('roll'))&&
   this.now-this.brain.lastMiss<1800&&a.duration<b.duration&&this.mp>=a.cost)reason='Faster attack after observed defense'
  if(!reason){this.switchCandidateSince=undefined;return false}
  if(this.switchCandidateReason!==reason){
   this.switchCandidateReason=reason
   this.switchCandidateSince=undefined
  }
  this.switchCandidateSince??=this.now
  if(this.now-this.switchCandidateSince<switchTiming.stable)return false
  if(!this.requestSwitch(reason))return false
  this.switchCandidateSince=undefined
  return true
 }
 removeArmorOrAccessory(id:string){
  const inv=this.equipment?.inv
  const position=inv?.positions.indexOf(id)??-1
  if(!inv||position<0||position===mainSlot||position===offSlot)return false
  this.effectRevision++
  inv.positions[position]=null
  inv.items=inv.items.filter(item=>item.id!==id)
  if(this.primary&&this.primary.inv!==inv){
   this.primary.inv.positions[position]=null
   this.primary.inv.items=this.primary.inv.items.filter(item=>item.id!==id)
  }
  this.gearBonus=bonuses(inv)
  this.stats=enemyModifierStats(this,equippedEnemyStats(this.naturalStats,inv,this.gearBonus))
  this.power?.sync(usableEnemyModifiers(this.gearBonus.mods))
  this.hp=clamp(this.hp,0,this.stats.maxHealth)
  this.mp=clamp(this.mp,0,this.stats.maxMana)
  this.stamina=clamp(this.stamina,0,this.stats.maxStamina)
  return true
 }
 get clip(){return this.atlas.states[this.action]}
 get pose(){return this.clip.poses[this.frame]}
 get tall(){return height[this.config.species]}
 get magicCost(){return this.weapon?profiles[this.weapon].cost:0}
 get attackProfile(){return this.atlas.basic??attacks[this.config.kit]}
 magicLog={basicAttempts:0,basicCasts:0,skillAttempts:0,skillCasts:0,projectiles:0,damage:0,heals:0}
 get weapon(){return this.equipment&&this.config.kit!=="fist"&&!instance(this.equipment.inv,mainSlot)?undefined:this.visual.weapon}
 get offhand(){
  if(!this.equipment)return this.config.kit==='sword'?'shield':this.visual.atlas.off
  const item=instance(this.equipment.inv,offSlot)
  return item?baseKey(item.definition):undefined
 }
 get shield(){return this.offhand==='shield'||this.offhand==='big_shield'}
 get guardingSkill(){return this.guardedUntil>this.now}
 reloadUntil=0
 buffUntil=0
 rageUntil=0
 empoweredUntil=0
 guardedUntil=0
 hiddenUntil=0
 barrierUntil=0
 barrier=0
 now=0
 get elemental(){return this.config.element&&elements.includes(this.config.element)?this.config.element:undefined}
 get outgoingScale(){return 1+Math.max(this.buffUntil>this.now?.12:0,this.rageUntil>this.now?.2:0,this.empoweredUntil>this.now?.15:0)}
 get alive(){return this.hp>0&&!this.removed&&this.ready}
 get exhausted(){return this.alive&&this.stamina===0&&!this.lock}
 get attacking(){return this.action.startsWith('attack_')||this.action==='ground_smash'}
 get guarding(){return this.guardingSkill||this.shield&&this.action==='guard'&&this.frame+1>=(this.clip.guardActivation??99)&&this.frame+1<=(this.clip.hold?.[1]??0)}
 get busy(){return this.switching||!!this.power?.channeling||!!this.power?.live("kneel")||this.guardingSkill||!!this.skill||this.dodgeTime>=0|| !this.clip.loop||!!this.cast||!!this.lock}
 get name(){return this.config.species==='Dragon'?this.config.profile:this.config.species==='Slime'?this.config.profile+' Slime':this.config.species+' '+this.config.profile}
 get damage(){
  const s=this.stats,w=this.weapon
  if(w){
   const natural=weighted(w,this.naturalStats.attributes)
   const bonus=this.gearBonus
   if(!bonus)return natural*s.damage+profiles[w].base
   const m=bonus.mods,p=profiles[w]
   const extra=p.cost?(m.magic??0)+(bonus.guard?.magic??0):(m.physical??0)+(p.speed?m.ranged??0:m.melee??0)
   return natural*s.damage+(weighted(w,s.attributes)-natural)+p.base*(m.baseScale??1)+extra
  }
  return ((this.config.species==='Dragon'?18:4)+(s.type==='physical'?s.meleeDamageBonus:s.magicalDamageBonus))*s.damage
 }
 local(p:number[]){return {x:this.x+this.facing*(p[0]-this.atlas.anchor[0]),y:p[1]-this.atlas.anchor[1]}}
 get boxes():Box[]{
  const p=this.pose,s=this.config.species
  if(s==='Dragon'){
   const head=this.local(p.head??p.bodyRoot),body=this.local(p.bodyRoot)
   return [{x:body.x-67,y:body.y-40,w:145,h:102},{x:head.x-54,y:head.y-32,w:110,h:69},{x:this.x-82,y:-74,w:151,h:74}]
  }
  if(s==='Slime'){
   const [x,y,w,h]=p.bounds,L=this.local([x,y])
   return [{x:L.x-(this.facing===1?0:w),y:L.y,w,h}]
  }
  const b=this.local(p.bodyRoot),h=this.local(p.head??p.bodyRoot),r=s==='Orc'?23:14
  return [{x:b.x-r,y:b.y-r*1.65,w:2*r,h:-b.y+r*1.65},{x:h.x-r,y:h.y,w:r*2,h:r*1.55}]
 }
 get active(){
  const f=this.frame+1,c=this.clip
  return c.groundImpact?c.groundImpact===f:!!c.active?.some(([a,b])=>f>=a&&f<=b)
 }
 get hitbox():Box|undefined{
  if(!this.attacking||!this.active||this.action==='attack_bow'||this.action==='attack_spit')return
  const p=this.pose,tip=p.suggestedCircle
  if(this.naturalCast?.radius){
   const r=this.naturalCast.radius
   return {x:this.x-r,y:-42,w:r*2,h:42}
  }
  if(this.action==='attack_tail'&&p.tail){
   const t=this.local(p.tail)
   return {x:t.x-26,y:t.y-32,w:52,h:64}
  }
  if(!tip)return
  const t=this.local(tip),r=tip[2]
  if(this.action==='attack_fire_breath'){const m=this.local(p.mouth??tip);return {x:m.x-(this.facing<0?208:0),y:m.y-22,w:208,h:85}}
  if(this.clip.groundImpact){
   const radius=this.config.species==='Dragon'?88:48
   return {x:t.x-radius,y:-42,w:2*radius,h:42}
  }
  const a=this.local(p.weaponGrip??(this.config.species==='Slime'?p.bodyRoot:tip))
  return {x:Math.min(a.x,t.x)-r,y:Math.min(a.y,t.y)-r,w:Math.abs(a.x-t.x)+r*2,h:Math.abs(a.y-t.y)+r*2}
 }
 play(action:string,state:string){
  this.state=state
  if(action===this.action)return
  this.naturalCast=undefined
  this.actionWear={}
  this.action=action;this.elapsed=this.frame=0;this.hit=false;this.tickAt=0
 }
 spend(amount:number){
  if(amount>this.stamina)return false
  this.stamina-=amount
  if(amount)this.regenDelay=1000
  return true
 }
 restore(){
  if(!this.alive)return
  this.hp=this.stats.maxHealth;this.mp=this.stats.maxMana;this.stamina=this.stats.maxStamina
 }
 absorb(actual:number){
  if(this.alive&&this.config.profile==='Black'&&actual>0)this.hp=Math.min(this.stats.maxHealth,this.hp+actual*(this.config.modifiers?.includes('EM04')?.15:.10))
 }
}

export class EnemyManager{
 effectTarget?:EffectTarget
 readonly effectStaminaSettings=gameplayDefaults
 onEquipmentEcho:(e:Enemy,echo:Echo)=>void=()=>{}
 activateEquipment(e:Enemy,manual=false){
  const p=e.power,target=this.effectTarget
  if(!p||!target?.hp||!e.alive||e.busy||e.exhausted||!e.effects.canAttack||(!manual&&(!e.target||e.tier<2)))return false
  const observed=manual?target.fighter.x:e.brain.lastX
  if(observed===undefined)return false
  const gap=Math.abs(observed-e.x)
  if(!manual){
   if(p.power===2&&(gap>240||e.tier>=4&&gap<55))return false
   if(p.power===3&&(gap>135||e.tier>=3&&e.hp>e.stats.maxHealth*.7&&!e.brain.repeated("guard")))return false
   if(p.power===4&&gap>100)return false
  }
  const point={x:observed,y:0}
  if(!p.activate(point))return false
  e.recordEquipment("Resonance "+p.power)
  e.play("idle","Equipment")
  return true
 }

 list:Enemy[]=[]
 private next=1
 time=0
 selected=0
 paused=false
 dummy=true
 incoming=true
 outgoing=true
 showHits=false
 showBodies=false
 showState=false
 showResources=false
 devFrameMs=0
 devProjectileCount=0
 detection=310
 pursuit=650
 halfWidth=960
 playerX=0
 private spawnDelay=0
 private spawning=false
 get autoSpawn(){return this.spawning}
 set autoSpawn(value:boolean){
  if(!value)this.spawnDelay=0
  this.spawning=value
 }
 private spawnRandom(ms:number){
  this.spawnDelay=Math.max(0,this.spawnDelay-ms)
  if(this.spawnDelay||this.list.length>=3)return
  const side=this.rng()<.5?-1:1
  const limit=this.halfWidth-40
  for(const d of [200,260,140,90]){
   for(const x of [this.playerX+side*d,this.playerX-side*d]){
    if(Math.abs(x)>limit||this.list.some(e=>Math.abs(e.x-x)<50))continue
    const roll=this.rng()
    let config:Spawn
    if(roll<.5){
     config={species:'Slime',profile:colors[Math.floor(this.rng()*colors.length)],kit:'natural',level:1,rank:'Normal'}
    }else if(roll>=.75){
     const species=roll>=.875?'Orc':'Goblin'
     const profile=(species==='Goblin'?roll>=.8125:roll<.9375)?'Shaman':'Mage'
     config={species,profile,kit:kits(species,profile)[0],element:profile==='Mage'?'electric':'ice',
      level:1,rank:this.rng()<.5?'Veteran':'Normal'}
    }else{
     // Fill the existing humanoid spawn band using the temporary class loadouts.
     const roster=classes.filter(profile=>profile!=='Mage'&&profile!=='Shaman')
     const slot=Math.min(roster.length*2-1,Math.floor((roll-.5)*4*roster.length*2))
     const species=slot>=roster.length?'Orc':'Goblin'
     const profile=roster[slot%roster.length]
     config={species,profile,kit:kits(species,profile)[0],level:1,rank:'Normal'}
    }
    this.spawn({...config,equipmentSeed:Math.floor(Math.random()*4294967296)},x)
    this.spawnDelay=5000
    return
   }
  }
  this.spawnDelay=500
 }
 ai=true
 autoSkills=true
 rng:()=>number=Math.random
 prepare?:(e:Enemy)=>Promise<void>
 onDeath: (event:Death)=>void|ReadonlySet<string>=()=>{}
 onRemove:(id:number)=>void=()=>{}
 skillImpacts:{x:number,y:number,started:number,healing?:boolean,owner?:number}[]=[]
 poisonPools:{source:Enemy,x:number,next:number,end:number}[]=[]
 private skillTarget?:Fighter
 private skillTargetValid=false
 groupCoordination=true
 tacticalSwitching=true
 resetGroup(selected?:Enemy){
  for(const e of this.list)if(!selected||e===selected||related(selected,e)){e.tactic=undefined;e.releaseSlot()}
 }
 groupInfo(e:Enemy){
  return {id:groupId(e),members:e.alive&&groupId(e)?[e,...nearby(e,this.list)]:[],tactic:e.tactic}
 }
 skillTest={ignoreResources:false,ignoreCooldown:false,showGeometry:false}
 playerHealthRatio=1
 onCurse:()=>void=()=>{}
 manualSkill(id:number,skill:string){
  const e=this.list.find(e=>e.id===id&&e.developer)
  if(!arenaTools||!e||!this.skillTarget||!this.skillTargetValid)return false
  const native=this.naturalSkills(e).find(d=>d.action===skill)
  return native?this.requestNatural(e,native,this.skillTarget,true):this.requestSkill(e,skill,this.skillTarget,true)
 }
 resetSkillTest(id:number){
  if(!arenaTools)return
  const e=this.list.find(e=>e.id===id&&e.developer)
  if(!e||!e.alive||e.busy)return
  e.skills.resetCooldowns();e.naturalCooldown=e.healDelay=0
  e.mp=e.stats.maxMana;e.stamina=e.stats.maxStamina
 }
 onFeedback?:(enemy:Enemy,message:string,damage?:number,channels?:Record<string,number>)=>void
 onStrike:(attack:Strike)=>void=()=>{}
 spawn(c:Spawn,x:number,dev=false){
  const e=new Enemy(this.next++,c,x,dev)
  e.facing=x>this.playerX?-1:1
  e.patrol=e.facing
  this.list.push(e)
  if(e.equipment){
   e.power=enemyPowers(e,this)
   e.power.sync(usableEnemyModifiers(e.gearBonus!.mods))
   e.effects.durationScale=key=>e.power!.status(key)
  }
  if(e.config.species==='Slime')e.storedLoot=swallowedLoot(e.config,crypto.randomUUID(),this.rng)
  if(this.prepare){
   e.ready=false
   this.prepare(e).then(()=>{if(!e.removed)e.ready=true}).catch(error=>{if(!e.removed){console.error(error);this.remove(e.id)}})
  }
  return e
 }
 remove(id:number){
  const i=this.list.findIndex(e=>e.id===id)
  if(i<0)return
  const [e]=this.list.splice(i,1);e.removed=true;e.brain.dispose();e.target=false;e.releaseSlot()
  e.cancelSkill();e.naturalCast=undefined;e.cast=0;e.healing=undefined
  e.disposeEquipmentRuntime()
  this.skillImpacts=this.skillImpacts.filter(impact=>impact.owner!==id)
  for(const ally of this.list){
   if(ally.healing===e)ally.healing=undefined
   if(ally.skill?.ally===e)ally.skill.ally=undefined
   if(ally.tactic?.protect===id){ally.tactic=undefined;ally.releaseSlot()}
  }
  if(this.poisonPools.length)this.poisonPools=this.poisonPools.filter(pool=>pool.source!==e)
  if(!this.list.length){
   this.skillImpacts.length=0
   if(arenaTools){this.devFrameMs=0;this.devProjectileCount=0}
  }
  if(this.selected===id)this.selected=0
  this.onRemove(id)
 }
 clear(){while(this.list.length)this.remove(this.list.at(-1)!.id)}
 reset(id:number){
  const e=this.list.find(x=>x.id===id)
  if(!e)return
  const chosen=id===this.selected
  this.remove(id)
  const n=this.spawn(e.config,e.home,e.developer)
  if(chosen)this.selected=n.id
 }
 focus(){
  let best:Enemy|undefined,score=-Infinity
  for(const e of this.list)if(e.alive){
   if(e.id===this.selected)return e
   const v=this.time-e.lastHit<3000?1e6+e.lastHit-this.time:this.time-e.lastAttack<2200?1e5+e.lastAttack-this.time:e.target?-Math.abs(this.playerX-e.x):-Infinity
   if(v>score){best=e;score=v}
  }
  return best
 }
 private die(e:Enemy,playerAttributed:boolean){
  if(e.action==='death')return
  e.cancelSkill();e.protectedUntil=e.buffUntil=e.rageUntil=e.empoweredUntil=e.guardedUntil=e.hiddenUntil=e.barrierUntil=e.barrier=e.reloadUntil=0
  e.hp=e.vx=e.push=e.lock=e.cast=0;e.target=false;e.healing=undefined;e.effects.clear()
  e.releaseSlot()
  e.brain.dispose();e.dodgeTime=-1
  e.cancelSwitch('Interrupted by death')
  e.play('death','Death')
  const live=e.equipment?.inv
  const equipped=live?live.items.filter(item=>live.positions.indexOf(item.id)>=bagSize):[]
  const alternate=e.alternate?.inv
  const reserve=alternate?alternate.items.filter(item=>[alternate.positions[mainSlot],alternate.positions[offSlot]].includes(item.id)&&!equipped.some(active=>active.id===item.id)):[]
  const stored=e.storedLoot
  e.storedLoot=undefined
  const transferred=this.onDeath({id:e.id,x:e.x,config:{...e.config},developer:e.developer,playerAttributed,equipped,reserve,stored})
  if(transferred?.size)for(const inventory of new Set([live,e.primary?.inv,e.reserve?.inv]))if(inventory){
   inventory.items=inventory.items.filter(item=>!transferred.has(item.id))
   inventory.positions=inventory.positions.map(id=>id&&transferred.has(id)?null:id)
  }
 }
 private seen=new WeakMap<Attack,Set<number>>()
 resetHits(a:Attack){this.seen.delete(a)}
 swing(a:Attack,from:Blade,to:Blade,w:Weapon){
  if(!this.incoming)return
  for(const e of this.list)if(e.alive&&e.boxes.some(b=>sweptBlade(from,to,b)))this.damage(e,a,w,to.hand.x)
 }
 damage(e:Enemy,a:Attack,w:Weapon,origin:number){
  if(!e.alive||e.power?.invulnerable||!this.incoming||a.owner!=='player')return
  const seen=this.seen.get(a)??new Set<number>()
  if(seen.has(e.id))return
  this.seen.set(a,seen);seen.add(e.id)
  if(a.accuracy!==undefined&&this.rng()*100>=a.accuracy){this.onFeedback?.(e,'MISS');return}
  if(dodging(e.dodgeTime,e.stats)){this.onFeedback?.(e,'DODGE');e.brain.outcome='Dodge';if(!a.secondary)e.power?.dodge();return}
  const front=(origin-e.x)*e.facing>=0
  const guard=e.guarding&&front
  if(guard&&e.perfectAttempt&&e.frame+1===e.clip.guardActivation&&e.elapsed<80){this.onFeedback?.(e,'PERFECT BLOCK');e.brain.outcome='Perfect Block';if(!a.secondary)e.power?.block(true,a.raw,'vx' in a);return}
  if(guard)e.brain.outcome='Block'
  const s=e.power?.defend(e.stats)??e.stats,crit=this.rng()*100<(a.criticalChance??0)?(a.criticalDamage??150)/100:1
  const cost=e.immunity||e.lock||a.secondary&&a.secondary!=='Returning Blade'&&a.secondary!=='Multishot'&&a.secondary!=='Arcane Echo'?0:pressure[w]
  const {remaining,ratio,broken}=overflow(e.stamina,cost*(e.guardingSkill&&guard?.75:1)*(guard?(e.power?.guardCost??1):1))
  const channels:Channels={}
  let total=0,blockedAmount=0
  for(const key of ['physical',...elements] as const){
   const raw=((a.type===key?a.raw:0)+(a.channels?.[key]??0))*crit
   if(!raw)continue
   const amount=key==='physical'?raw*100/(100+s.physicalDefense*(1-(a.penetration??0))):resist(raw,s.res[key]-(key==='electric'&&e.effects.active('wet')?20:0))
   const shield=e.offhand==='big_shield'?guards.big_shield:guards.shield
   const reduction=guard?clamp((key==='physical'?shield.physical:shield.elemental)*(e.gearBonus?.mods.guardScale??1),0,1):0
   channels[key]=amount*(1-reduction*(1-ratio));total+=channels[key]!
   blockedAmount+=amount-channels[key]!
  }
  let damage=total*(this.time<e.protectedUntil?.85:1)*(this.time<e.rageUntil?1.10:1)
  if(e.barrierUntil>this.time){
   const absorbed=Math.min(e.barrier,damage)
   e.barrier-=absorbed;damage-=absorbed
  }
  if(guard&&!a.secondary)e.power?.block(false,blockedAmount,"vx" in a)
  if(e.power){
   e.power.start("combat",5000)
   damage=e.power.damage(damage,channels,!("vx" in a)&&!a.secondary,Math.max(0,a.raw-total))
  }
  if(damage>0)e.hiddenUntil=0
  const hpBefore=e.hp
  e.hp=Math.max(0,e.hp-Math.round(damage));e.lastHit=this.time;e.hpDelay=5000
  const lost=hpBefore-e.hp
  const report=(statuses:string[]=[])=>this.onFeedback?.(e,[guard?'BLOCK':'',crit>1?'CRITICAL':'',...statuses].filter(Boolean).join(' '),lost,channels)
  if(!a.secondary){
   if(guard&&e.stamina>remaining)e.wear("shield",a)
   if(damage>0&&hpBefore>e.hp)e.wear("armor",a)
  }
  if(damage>0){
   const lethal=!e.hp
   e.power?.survive()
   if(lethal&&e.hp)e.recordEquipment(e.power?.mode===1?"The Undying King":"Second Life")
  }
  if(damage>0&&!a.secondary&&!("vx" in a)&&e.alive&&e.config.modifiers?.includes("EM12"))
   this.onEquipmentEcho(e,{due:this.time,source:"Thorned",amount:Math.min(hpBefore,Math.round(damage))*.1,type:"physical",x:e.x,radius:120})
  if(!e.hp){report();this.die(e,a.owner==='player');return}
  if(e.power?.live("kneel")){report();e.cancelSkill();e.cancelSwitch("Resurrection");e.play("idle","Revive");return}
  const active=e.effects.meters.filter(m=>m.left).map(m=>m.key)
  if(damage>0){e.effects.hit(channels,a.buildup);e.playerStatusSource=a.owner==='player'}
  report(e.effects.meters.filter(m=>m.left&&!active.includes(m.key)).map(m=>m.key.toUpperCase()))
  e.stamina=Math.min(remaining,e.stats.maxStamina)
  if(cost)e.regenDelay=1000
  if(e.lock)return
  e.push=Math.sign(e.x-origin)*(a.power??0)*100/(100+s.knockbackResistance)*(guard?.5:1)*(e.power?.rigid?0:(1-(e.power?.val(55,.5,.625)??0))*(e.power&&e.power.m.S3>=4?.7:1))
  if(broken){
   e.guardedUntil=0
   e.cancelSkill()
   e.dodgeTime=-1;e.brain.pending=undefined
   e.lock=guard?s.guardBreak:s.stagger;e.cast=0;e.healing=undefined
   e.play(e.atlas.states.stagger?'stagger':'hit_heavy',guard?'Guard Break':'Stagger')
  }else if(!guard&&!e.busy&&!e.reactionDelay){
   e.play(cost>=15?'hit_heavy':'hit_light','Hit Reaction');e.reactionDelay=1400
  }
 }
 healTarget(e:Enemy){
  if(!e.alive||e.config.profile!=='Pink')return
  const available=(ally:Enemy)=>!this.groupCoordination||e.tier<3||
   !this.list.some(other=>other!==e&&other.alive&&other.cast>0&&other.healing===ally)
  if(e.hp<.3*e.stats.maxHealth&&available(e))return e
  let best:Enemy|undefined,ratio=.7
  for(const n of this.list){
   if(n===e||!n.alive||n.config.species!=='Slime'||Math.abs(n.x-e.x)>180||!available(n))continue
   if(n.hp/n.stats.maxHealth<ratio){best=n;ratio=n.hp/n.stats.maxHealth}
  }
  return best??(e.hp<.7*e.stats.maxHealth&&available(e)?e:undefined)
 }
 naturalSkills(e:Enemy){
  return e.config.species==='Dragon'?dragonSkills:e.config.species==='Slime'?[slimeSkills[e.config.profile]]:[]
 }
 requestNatural(e:Enemy,d:NaturalSkill,p:Fighter,manual=false){
  const test=arenaTools&&manual&&e.developer?this.skillTest:undefined
  const reject=(reason:string)=>{e.naturalReason=reason;return false}
  if(!this.naturalSkills(e).includes(d)||!e.alive||!e.ready||e.busy||!e.effects.canAttack)return reject('Unavailable or existing action committed')
  if(d.action==='passive')return reject('Passive on eligible damage')
  if(d.action==='healing_pulse'){
   const ally=this.healTarget(e)
   if(e.healDelay&&!test?.ignoreCooldown)return reject('Skill on cooldown')
   if(!ally)return reject('No living Slime below 70% HP in range')
   e.play('idle','Healing Pulse');e.cast=600;e.healing=ally;e.healDelay=d.cooldown;e.naturalReason='Casting'
   return true
  }
  if((e.naturalCooldown||e.cooldown)&&!test?.ignoreCooldown)return reject('Skill on cooldown')
  const gap=p.x-e.x
  if(Math.abs(gap)>d.range)return reject('Target out of range')
  const release=e.atlas.states[d.action]?.projectileRelease
  const origin=release?e.atlas.states[d.action].poses[release-1].projectileOrigin:undefined
  if(origin&&d.action!=='attack_fire_breath'&&Math.abs(gap)<=origin[0]-e.atlas.anchor[0])return reject('Target inside muzzle distance')
  if(!test?.ignoreResources&&e.mp<d.mana)return reject('Insufficient Mana')
  if(!test?.ignoreResources&&e.stamina<d.stamina)return reject('Insufficient Stamina')
  if(d.action==='attack_tail'&&gap*e.facing<0)return reject('Authored sweep does not reach a target behind the committed facing')
  if(gap&&d.action!=='attack_tail')e.facing=Math.sign(gap)
  if(!test?.ignoreResources){e.spend(d.stamina);e.mp-=d.mana}
  e.naturalCooldown=d.cooldown
  e.play(d.action,'Attack');e.naturalCast=d;e.naturalReason='Casting';e.cycle++
  return true
 }
 private event(e:Enemy,p:Fighter){
  const clip=e.clip,breath=e.action==='attack_fire_breath'
  const ranged=!breath&&clip.projectileRelease===e.frame+1
  const box=e.magicCost||e.action==='attack_fireball'?undefined:e.hitbox
  if(e.active&&!e.hit&&e.naturalCast?.name==='Poison Pool'){
   e.hit=true
   if(this.outgoing)this.poisonPools.push({source:e,x:e.x,next:this.time,end:this.time+2000})
   return
  }
  if(e.hit&&!breath||!ranged&&!box)return
  if(box&&!overlap(box,{x:p.x-12,y:p.y-p.height,w:24,h:p.height}))return

  e.hiddenUntil=0;e.hit=true;e.lastAttack=this.time
  const pt=e.local((breath?e.pose.mouth:undefined)??e.pose.projectileOrigin??e.pose.bodyRoot)
  if(ranged&&e.weapon==='crossbow'&&(!e.power?.has(30)||e.power.every("repeaterBolt",3)))e.reloadUntil=this.time+850*(e.power?.quick??1)
  if(this.outgoing)this.onStrike({source:e,action:e.action,x:ranged||breath?pt.x:e.x,y:pt.y,raw:breath?e.damage*.35:e.damage*e.outgoingScale,
   cost:e.weapon?pressure[e.weapon]:naturalPressure[e.action]??0,ranged,
   humanoid:!!e.naturalCast||e.config.species==='Dragon'||e.action==='attack_elastic', element:e.naturalCast?.element??(ranged&&e.magicCost?(e.elemental??spells[e.weapon!]):undefined)})
 }
 private skillEligibility(e:Enemy,id:string,p:Fighter,manual=false){
  const definition=humanoidSkills.find(d=>d.id===id)
  if(!definition)return {reason:'Unknown skill'}
  if(!e.alive||!e.effects.canAttack||e.lock||e.power?.channeling||e.power?.live("kneel"))return {reason:'Enemy incapacitated'}
  if(!e.ready)return {reason:'Artwork loading'}
  if(e.disabledSkills.has(id))return {reason:'Skill disabled'}
  if(e.busy)return {reason:'Existing action committed'}
  if(!definition.clips[e.config.species.toLowerCase()])return {reason:'Missing animation'}
  const target=targetKind(definition),gap=p.x-e.x
  if(definition.classId!==e.config.profile||definition.weapon!==e.weapon)return {reason:'Incompatible class or weapon'}
  if(!e.skills.owns(id))return {reason:'Incompatible off-hand or loadout'}
  if(id==='defender.taunt')return {reason:'No hostile AI target accepts Taunt in this encounter'}
  if(id==='marksman.rapid_reload'&&e.reloadUntil<=this.time+definition.release)return {reason:'No reload time remaining at activation'}
  if(id.startsWith('mage.elemental_')&&!e.elemental)return {reason:'Configure an element'}
  if(['rogue.retreat','archer.quick_escape'].includes(id)&&Math.abs(gap)>40)return {reason:'Target out of escape range'}
  if(id==='defender.protective_stance'&&this.time<e.protectedUntil)return {reason:'Protection already active'}
  if(id==='assassin.backstab'&&(p.facing!==Math.sign(gap)||Math.abs(gap)<1))return {reason:'Requires a target facing away'}
  const coordinate=this.groupCoordination&&!manual&&e.tier>=3&&e.target
  const protectedAlly=coordinate&&id==='defender.protective_stance'&&e.tactic?.protect!==undefined
   ?this.list.find(other=>other.id===e.tactic?.protect&&other.alive):undefined
  if(coordinate&&id==='defender.protective_stance'&&protectedAlly&&
     Math.abs(protectedAlly.x-e.x)>definition.geometry.rangePx)return {reason:'Protected ally outside skill radius'}
  if(coordinate&&(id==='defender.protective_stance'||id==='warrior.battle_cry')){
   const beneficiary=protectedAlly&&id==='defender.protective_stance'?protectedAlly:e
   if(this.list.some(other=>other!==e&&other.alive&&related(other,e)&&other.skill?.definition.id===id&&
     !other.skill.released&&Math.abs(other.x-beneficiary.x)<=other.skill.definition.geometry.rangePx))
    return {reason:'Nearby ally is already casting this support skill'}
  }
  const ally=target==='ally'?this.list.filter(ally=>ally.alive&&ally.config.species===e.config.species&&
   Math.abs(ally.x-e.x)<=definition.geometry.rangePx&&
   (!coordinate||!e.config.groupId||related(e,ally))&&
   (!coordinate||!this.list.some(other=>other!==e&&other.alive&&other.skill?.definition.id===id&&
    !other.skill.released&&other.skill.ally===ally))&&(id==='shaman.healing'?ally.hp<ally.stats.maxHealth*.7:this.time>=ally.empoweredUntil))
   .sort((a,b)=>a.hp/a.stats.maxHealth-b.hp/b.stats.maxHealth||a.id-b.id)[0]:undefined
  if(target==='ally'&&!ally)return {reason:id==='shaman.healing'?'No living ally below 70% HP in range':'No eligible ally in range'}
  const resources={mp:e.mp,stamina:e.stamina}
  const context={classId:e.config.profile,rank:e.config.rank,weapon:e.weapon??'',tier:e.tier,
   distance:target==='ally'?Math.abs(ally!.x-e.x):target==='self'?0:Math.abs(gap),targetKind:target,targetValid:true,ready:true,resources}
  const debug=arenaTools&&manual&&e.developer?this.skillTest:undefined
  const power=e.power
  const cost=power?.cost(definition.mp)??definition.mp
  const payable=power?.payable(definition.mp)??e.mp>=cost
  const override={...debug,mpCost:payable?Math.min(e.mp,cost):cost}
  const hpCost=payable&&!debug?.ignoreResources?Math.max(0,cost-e.mp)*(power?.val(61,1,.75)??0):0
  return {definition,context,override,resources,ally,gap,hpCost,reason:e.skills.rejection(id,context,this.time,override)}
 }
 skillRejection(e:Enemy,id:string){
  if(!this.skillTarget||!this.skillTargetValid)return 'No live player target'
  return this.skillEligibility(e,id,this.skillTarget,true).reason
 }
 requestSkill(e:Enemy,id:string,p:Fighter,manual=false){
  const {definition,context,override,resources,ally,gap,hpCost,reason}=this.skillEligibility(e,id,p,manual)
  if(e.magicCost&&!manual)e.magicLog.skillAttempts++
  if(reason||!definition||!context||!resources){
   if(manual||e.magicCost)e.skillDecision={id,reason:reason??'Unavailable'}
   return false
  }
  const cast=e.skills.start(id,context,this.time,override)
  if(!cast)return false
  if(e.magicCost&&!manual)e.magicLog.skillCasts++
  e.mp=resources.mp;e.stamina=resources.stamina;e.hp=Math.max(1,e.hp-(hpCost??0))
  if(definition.stamina)e.regenDelay=1000
  if(gap)e.facing=Math.sign(gap)
  e.skillDecision={id,reason:manual?'Manual cast':'Eligible at AI decision'}
  e.skill={definition,started:cast.startedAt,elapsed:0,hit:new Set(),released:false,aimX:p.x,aimY:p.y-p.height*.5,ally}
  e.releaseSlot();e.brain.pending=undefined;e.play('idle','Skill')
  return true
 }
 private advanceSkill(e:Enemy,p:Fighter,valid:boolean){
  const cast=e.skill
  if(!cast)return
  if(!valid||e.lock||!e.effects.canAttack){e.cancelSkill();return}
  const d=cast.definition,prior=cast.elapsed
  cast.elapsed=Math.min(d.duration,this.time-cast.started)
  if(d.id==='archer.quick_escape'||d.id==='rogue.retreat'){
   const span=Math.max(0,Math.min(600,cast.elapsed)-Math.max(300,prior))
   const bound=this.bound(e)
   if(!e.effects.rooted)e.x=clamp(e.x+skillTravelFacing(d.id,e.facing)*d.geometry.rangePx*span/300,-bound,bound)
  }
  if((d.id==='knight.charge'||d.id==='assassin.shadow_strike')&&!cast.hit.has(0)){
   const span=Math.max(0,Math.min(600,cast.elapsed)-Math.max(300,prior))
   if(span&&!e.effects.rooted){
    const bound=this.bound(e)
    const distance=Math.abs(clamp(e.x+e.facing*d.geometry.rangePx*span/300,-bound,bound)-e.x)
    const gap=(p.x-e.x)*e.facing
    const contact=gap>=0&&gap<=distance+24&&p.y>=-40
    e.x+=e.facing*(contact?Math.max(0,gap-24):distance)
    if(contact){
     cast.hit.add(0)
     if(this.outgoing)this.onStrike({source:e,action:d.id,x:e.x,y:-32,raw:e.damage*d.multiplier*e.outgoingScale,
      cost:e.weapon?pressure[e.weapon]:0,ranged:false,humanoid:true})
    }
   }
  }
  if(!cast.released&&cast.elapsed>=d.release){
   cast.released=true
   if(d.id==='defender.protective_stance'){
    for(const ally of this.list)if(ally.alive&&(ally===e||ally.config.species===e.config.species)&&
      Math.abs(ally.x-e.x)<=d.geometry.rangePx)ally.protectedUntil=cast.started+d.release+2000
   }
   const until=cast.started+d.release
   const allies=this.list.filter(other=>other.alive&&other.config.species===e.config.species&&
     Math.abs(other.x-e.x)<=d.geometry.rangePx)
   if(d.id==='warrior.battle_cry')for(const ally of allies)ally.buffUntil=until+3000
   if(d.id==='defender.shield_wall')e.guardedUntil=until+2000
   if(d.id==='berserker.rage')e.rageUntil=until+3000
   if(d.id==='assassin.stealth')e.hiddenUntil=until+2000
   if(d.id==='mage.arcane_barrier'){e.barrier=e.stats.maxHealth*.12;e.barrierUntil=until+2000;e.power?.recordCast()}
   if(d.id==='marksman.rapid_reload')e.reloadUntil=Math.max(this.time,e.reloadUntil-450)
   const ally=cast.ally
   if(ally?.alive&&Math.abs(ally.x-e.x)<=d.geometry.rangePx){
    if(d.id==='shaman.healing'&&ally.hp<ally.stats.maxHealth*.7){
     const before=ally.hp
     ally.hp=Math.min(ally.stats.maxHealth,ally.hp+ally.stats.maxHealth*.1)
     this.onFeedback?.(ally,'HEAL',ally.hp-before,{heal:ally.hp-before})
     e.magicLog.heals++
     e.power?.recordCast()
    }
    if(d.id==='shaman.empower'){ally.empoweredUntil=until+3000;e.power?.recordCast()}
   }
   if(d.id==='shaman.curse'&&this.outgoing&&Math.abs(p.x-e.x)<=d.geometry.rangePx){
    this.onCurse()
    e.power?.recordCast()
   }
   if(d.profile==='P'&&this.outgoing){
    const clip=e.skillClip!
    const origin=clip.poses[skillFrame(clip,d.release)].projectileOrigin??[clip.anchor[0]+20,clip.anchor[1]-40]
    const x=e.x+(origin[0]-clip.anchor[0])*e.facing,y=origin[1]-clip.anchor[1]
    const angle=Math.atan2(cast.aimY-y,Math.max(1,(cast.aimX-x)*e.facing))
    e.hiddenUntil=0
    if(e.weapon==='crossbow'&&(!e.power?.has(30)||e.power.every("repeaterBolt",3)))e.reloadUntil=this.time+850*(e.power?.quick??1)
    const action=e.weapon==='crossbow'?'attack_crossbow':e.weapon==='shuriken'?'attack_throw':e.weapon==='wand'?'attack_magic_1h':'attack_bow'
    const hit=new Set<'player'|'dummy'>()
    const spread=d.id==='archer.multi_shot'?[-Math.PI/12,0,Math.PI/12]:[0]
    for(const [index,delta] of spread.entries()){
     this.onStrike({source:e,action,x,y,raw:e.damage*d.multiplier*(d.id==='mage.elemental_bolt'?1:e.outgoingScale),
      cost:(e.weapon?pressure[e.weapon]:0)*(d.id==='marksman.power_shot'?1.2:1),ranged:true,humanoid:true,
      element:d.id==='mage.elemental_bolt'?e.elemental:undefined,
      skill:{angle:angle+delta,range:d.geometry.rangePx,hit,explosive:d.id==='marksman.explosive_bolt',last:index===spread.length-1}})
    }
   }
  }
  d.impacts.forEach(([from,to],index)=>{
   if(e.skill!==cast||cast.hit.has(index)||cast.elapsed<from||prior>=to||!this.outgoing)return
   if(d.id==='assassin.backstab'&&p.facing!==e.facing)return
   if(d.id==='mage.elemental_burst'?
       Math.hypot(p.x-cast.aimX,p.y)>48+12:!skillContact(d,(p.x-e.x)*e.facing,p.y))return
   cast.hit.add(index);e.lastAttack=this.time;e.hiddenUntil=0
   const pressureScale:Record<string,number>={
    'warrior.power_strike':1.15,'berserker.whirlwind':.4,'berserker.earth_splitter':1.25,
    'spearman.impale':1.2,'brawler.rapid_punch':.4,'brawler.uppercut':1.25,'brawler.crushing_blow':1.3
   }
   const cost=d.id==='warrior.shield_bash'?12:(e.weapon?pressure[e.weapon]:0)*(pressureScale[d.id]??1)
   const factor=d.id==='knight.execution'&&this.playerHealthRatio<=.25?1.60:d.multiplier
   const element=d.id==='mage.elemental_burst'?e.elemental:undefined
   this.onStrike({source:e,action:d.id,x:element?cast.aimX:e.x,y:-e.tall*.5,
    raw:e.damage*factor*(element?1:e.outgoingScale),cost,ranged:false,humanoid:true,element})
  })
  if(e.skills.advance(this.time)){e.skill=undefined;e.play('idle','Idle')}
 }
 private animate(e:Enemy,ms:number,p:Fighter,enabled:boolean){
  const c=e.clip
  // Split the step at authored boundaries. Breath uses accumulated active time.
  while(ms>0){
   const span=Math.min(ms,c.ms[e.frame]-e.elapsed)
   if(enabled&&e.attacking){
    if(e.action==='attack_fire_breath'&&e.active){
     e.tickAt+=span
     while(e.tickAt>=250){e.tickAt-=250;this.event(e,p)}
    }else this.event(e,p)
   }
   if(e.clip!==c)return
   e.elapsed+=span;ms-=span
   if(e.elapsed<c.ms[e.frame])break

   e.elapsed=0
   if(++e.frame===c.ms.length){
    if(c.loop)e.frame=0
    else if(!e.alive){this.remove(e.id);return}
    else if(e.lock){e.frame--;e.elapsed=0;return}
    else{
     if(e.attacking){
      e.cooldown=550
      if(e.weapon==='crossbow')e.reloadUntil=Math.max(e.reloadUntil,this.time+850)
      if(!e.hit){e.brain.outcome='Miss';e.brain.lastMiss=this.time}
     }
     e.play('idle','Idle');return
    }
   }
   if(enabled&&e.attacking&&e.action!=='attack_fire_breath')this.event(e,p)
  }
 }
 private bound(e:Enemy){
  return Math.max(0,this.halfWidth-Math.min(e.radius+10,178))
 }
 // Only the player is a pursuit candidate. The dummy belongs to Encounter.
 private track(e:Enemy,p:Fighter,valid:boolean){
  if(e.slot&&Math.abs(p.x+e.slot)>this.bound(e))e.releaseSlot()
  const dragon=e.config.species==='Dragon'
  const leash=dragon?Math.max(900,this.pursuit):this.pursuit
  const distance=Math.abs(p.x-e.home)
  if(!valid||distance>leash){
   if(e.target){e.homeward=true;e.brain.disengage()}
   e.target=false
   e.tactic=undefined
   e.releaseSlot()
  }else if(!e.target&&distance<=leash-8&&Math.abs(p.x-e.x)<=(dragon?Math.max(this.detection,520):this.detection)){
   e.target=true
   e.homeward=false
  }
 }
 // Slots guide movement only. A committed attack keeps its facing through recovery.
 private position(e:Enemy,reach:number,ranged:boolean){
  const limit=this.bound(e)
  const goal=e.tactic?.offset
  if(goal!==undefined&&Math.abs(this.playerX+goal)<=limit){
   if(e.slot!==goal||e.range!==reach){e.releaseSlot();e.slot=goal;e.range=reach}
   return
  }
  if(e.slot&&e.range===reach&&Math.abs(this.playerX+e.slot)<=limit)return
  e.releaseSlot()
  e.range=reach
  const outer=reach-(ranged?12:2)
  const bias=e.brain.adaptation
  const inner=ranged?Math.min(155,outer):Math.min(outer,e.radius+9)
  const side=Math.sign(e.x-this.playerX)||-e.facing
  const present=bias?clamp((outer+inner)/2+bias,inner,outer):clamp(Math.abs(e.x-this.playerX),inner,outer)
  let best=-Infinity
  for(let i=-1;i<10;i++){
   const offset=i<0?side*present:side*(i%2?-1:1)*(outer-(outer-inner)*(i>>1)/4)
   if(Math.abs(this.playerX+offset)>limit)continue
   let score=1
   for(const n of this.list){
    if(n===e||!n.alive||!n.slot)continue
    const distance=Math.abs(offset-n.slot)
    score=Math.min(score,distance/(e.radius+n.radius))
    if(distance<1)score-=.2
   }
   // Prefer the current side until crowded. Ties keep deterministic order.
   if(i>0&&i%2)score-=ranged?1.1:.12
   if(score>best){best=score;e.slot=offset}
   if(score===1)break
  }
 }
 private humanoidReach(e:Enemy,bow:boolean,ranged:boolean){
  return bow?245:ranged?140:Math.min(e.config.species==='Orc'?74:53,profiles[e.weapon!].reach+e.radius-10)
 }
 private updateGroup(e:Enemy,reach:number,ranged:boolean){
  const next=this.groupCoordination?groupPlan(e,this.list,this.time,this.bound(e),reach,ranged):undefined
  if(e.tactic?.offset!==next?.offset)e.releaseSlot()
  e.tactic=next
 }
 private decide(e:Enemy,p:Fighter,ms:number,due:boolean){
  const d=p.x-e.x,gap=Math.abs(d),dir=Math.sign(d)||e.facing
  const s=e.config.species,dragon=s==='Dragon',slime=s==='Slime',bow=e.weapon==='bow'||e.weapon==='crossbow',
   ranged=bow||!!e.weapon&&profiles[e.weapon].speed>0
  const limit=this.bound(e),home=clamp(e.home,-limit,limit)
  if(Math.abs(e.x-home)<3)e.homeward=false

  let move=dir,run=false
  if(!e.target){
   if(e.homeward){move=Math.sign(home-e.x)}
   else{
    if(dragon||limit<3){e.play('idle','Idle');return}
    if(e.x>=Math.min(home+62,limit)-1)e.patrol=-1
    else if(e.x<=Math.max(home-62,-limit)+1)e.patrol=1
    move=e.patrol
    if((this.time+e.id*127)%5500<1750){e.play('idle','Idle');return}
   }
  }else{
   let action:string,reach:number
   if(slime){
    action=gap>(e.range===225?96:112)?'attack_spit':['attack_body_slam','attack_elastic','attack_jump'][e.cycle%3]
    reach=action==='attack_spit'?225:action==='attack_elastic'?69:43
   }else if(dragon){
    action=gap>295?'attack_fire_breath':gap>=228?'attack_bite':gap>145?'attack_tail':gap<92||e.cycle%2?'attack_stomp':'attack_claw'
    reach=action==='attack_fire_breath'?410:action==='attack_bite'?282:action==='attack_tail'?178:131
   }else{
    if(!e.weapon){
     e.releaseSlot()
     e.vx=-dir*60*e.stats.movementMultiplier*e.loadPenalty.move*e.effects.speed
     e.play('walk','Disengage')
     return
    }
    action=e.atlas.basic??attacks[e.config.kit]
    reach=this.humanoidReach(e,bow,ranged)
   }
   if(e.reloadUntil>this.time&&e.weapon==='crossbow'){e.play('idle','Reload');return}
   const heavy=action==='attack_heavy'||action==='ground_smash'||dragon
   const cost=e.magicCost?0:heavy?20:8
   if(dragon)e.range=reach
   else{
    if(due&&slime)this.updateGroup(e,reach,action==='attack_spit')
    this.position(e,reach,ranged||action==='attack_spit')
    const delta=d+e.slot
    const error=Math.abs(delta)
    e.settled=error<=(e.settled?9:2)
    move=Math.sign(delta)
    if(e.settled&&gap>reach&&e.tactic?.offset===undefined){e.settled=false;move=dir}
   }
   // Inside the dead zone separate first. Do not shoot from behind the muzzle.
   const release=ranged?e.atlas.states[action].projectileRelease:undefined
   const muzzle=release?e.atlas.states[action].poses[release-1].projectileOrigin:undefined
   const minimum=muzzle?muzzle[0]-e.atlas.anchor[0]:0
   const inRange=gap>Math.max(5,minimum)&&gap<=reach&&dir===e.facing
   const mana=action==='attack_fire_breath'?10:e.magicCost
   const brain=e.brain
   if(due)brain.evaluate(e,p,this.time,limit,cost,e.power?.payable(mana)?Math.min(e.mp,e.power.cost(mana)):mana,inRange,this.rng)
   if(e.magicCost&&due&&inRange&&!e.cooldown)e.magicLog.basicAttempts++
   if(brain.intention==='Attack'&&due&&inRange&&!e.cooldown&&(e.power?e.power.payable(mana):e.mp>=mana)&&e.spend(cost)){
    if(e.power&&mana)e.power.pay(mana)
    else e.mp-=mana
    if(e.magicCost)e.magicLog.basicCasts++
    brain.pending=undefined
    e.play(action,'Attack');e.cycle++;return
   }
   if(brain.intention==='Retreat'&&this.time<brain.until&&limit+e.x*dir>2){
    e.vx=e.effects.direction(-dir)*60*e.stats.movementMultiplier*e.effects.speed*(e.power?.move??1)*e.loadPenalty.move
    e.play(e.vx?'walk':'idle','Retreat');return
   }
   // While cooling down there is time to spread out, but never waste a legal
   // strike to reach a slot. Don't move during a pending defensive response.
   const spread=e.cooldown>0&&!dragon&&!e.settled&&!brain.pending&&
    (e.tactic?.offset!==undefined||bow||brain.adaptation!==0||e.slot*dir>0&&this.list.some(n=>n!==e&&n.alive&&Math.abs(n.x-e.x)<e.radius+n.radius))
   if(gap<=5&&e.cooldown&&!spread){e.play('idle','Recovery');return}
   const recoverMove=e.tactic?.recover&&e.cooldown>0&&!e.settled&&!brain.pending
   if(e.settled&&e.tactic?.offset!==undefined||inRange&&!spread||brain.intention==='Recover'&&!recoverMove||brain.intention==='Maintain Distance'&&brain.pending){
    e.play('idle',e.exhausted?'Exhausted':brain.intention==='Recover'?'Recover':'Recovery');return
   }
   run=e.loadPenalty.run&&!e.tactic?.recover&&gap>reach+(e.action==='run'?78:96)&&e.stamina>cost+6+tiers[e.tier-1].reserve
  }
  if(run)e.spend(6*ms/1000*(e.power?.st.runningCost??1))
  if(!e.target)e.facing=move
  e.vx=e.effects.direction(move)*(run?150:60)*(s==='Orc'?.78:slime?.85:1)*e.stats.movementMultiplier*e.effects.speed*(e.power?.move??1)*e.loadPenalty.move
  e.play(e.vx?run?'run':'walk':'idle',!e.target?e.homeward?'Return':'Patrol':run?'Run':'Approach')
 }
 step(ms:number,p:Fighter,half:number,valid=true,shots:readonly Projectile[]=[],deferRepairs=false){
  this.time+=ms;this.playerX=p.x;this.halfWidth=half
  if(this.skillImpacts.length)this.skillImpacts=this.skillImpacts.filter(impact=>this.time-impact.started<500)
  if(this.poisonPools.length){
   for(const pool of this.poisonPools)while(pool.source.alive&&!pool.source.removed&&pool.next<this.time&&pool.next<pool.end){
    pool.next+=500
    if(valid&&this.outgoing&&Math.abs(p.x-pool.x)<=55&&p.y>=-24)
     this.onStrike({source:pool.source,action:'poison_pool_tick',x:pool.x,y:0,raw:pool.source.damage*.35,cost:0,ranged:false,element:'earth'})
   }
   this.poisonPools=this.poisonPools.filter(pool=>pool.source.alive&&!pool.source.removed&&this.time<pool.end)
  }
  if(arenaTools){
   this.skillTarget=p;this.skillTargetValid=valid
   this.devFrameMs=ms;this.devProjectileCount=shots.length
  }
  const enabled=this.ai&&!this.paused
  if(this.autoSpawn&&enabled&&valid)this.spawnRandom(ms)
  for(const e of this.list){
   e.startX=e.x;e.now=this.time
   if(e.alive&&!this.paused)this.track(e,p,enabled&&valid&&e.effects.canAttack)
   if(e.tactic&&(!this.groupCoordination||!e.alive||!e.target||e.tier<2||
      e.tactic.protect!==undefined&&!this.list.some(ally=>ally.id===e.tactic?.protect&&ally.alive&&related(e,ally)))){
    e.tactic=undefined;e.releaseSlot()
   }
  }
  for(let i=this.list.length-1;i>=0;i--){
   const e=this.list[i],s=e.stats
   if(!e.ready)continue
   if(!e.alive){this.animate(e,ms,p,false);continue}
   const parts=this.onFeedback&&e.effects.dotChannels(ms)
   const dot=e.effects.tick(ms)
   if(dot){
    const damage=e.power?.damage(dot)??dot
    if(damage>0){
     this.onFeedback?.(e,'DOT',Math.min(e.hp,damage),parts)
     e.hp=Math.max(0,e.hp-damage)
     e.hpDelay=5000
     e.power?.survive()
    }
   }
   if(!e.hp){this.die(e,e.playerStatusSource);continue}
   e.vx=0
   const dt=ms/1000
   const power=e.power
   const beforeCommit=e.switching&&!e.switchCommitted?
    clamp(e.switchStarted!+switchTiming.commit-(this.time-ms),0,ms):ms
   e.queueRepair(beforeCommit)
   if(power){
    power.moving=Math.abs(e.actualVx)>0
    power.committed=e.attacking||!!e.skill
    power.targetFacing=p.facing
    power.tick(ms,{x:e.x,facing:e.facing,guard:e.guarding?"shield":"none"})
   }
   e.naturalCooldown=Math.max(0,e.naturalCooldown-ms)
   e.dodgeDelay=Math.max(0,e.dodgeDelay-ms)
   e.cooldown=Math.max(0,e.cooldown-ms);e.guardDelay=Math.max(0,e.guardDelay-ms)
   e.healDelay=Math.max(0,e.healDelay-ms);e.hpDelay=Math.max(0,e.hpDelay-ms)
   e.immunity=Math.max(0,e.immunity-ms);e.reactionDelay=Math.max(0,e.reactionDelay-ms)
   if(!e.hpDelay)e.hp=Math.min(s.maxHealth,e.hp+(s.hpRegenPerSecond*(power?.hpRate??1)+(e.config.modifiers?.includes("EM10")?s.maxHealth*.005:0))*dt*(e.effects.active('burn')?.5:1))
   e.mp=Math.min(s.maxMana,e.mp+s.manaRegenPerSecond*(power?.mpRate??1)*dt)
   if(e.lock){
    e.lock=Math.max(0,e.lock-ms)
    if(!e.lock){e.stamina=s.maxStamina*(e.config.modifiers?.includes("EM09")?.4:.3);e.immunity=1500;e.play('idle','Idle')}
   }else{
    e.stamina=Math.min(s.maxStamina,e.stamina+Math.max(0,ms-e.regenDelay)*s.regen*e.loadPenalty.regen*(power?.has(56)&&e.stamina<s.maxStamina*.25?1+power.val(56,1,1.25):1)/1000)
   }
   e.regenDelay=Math.max(0,e.regenDelay-ms)
   if(enabled&&e.target&&Math.abs(p.x-e.x)>5){
    const facing=Math.sign(p.x-e.x)
    if(facing!==e.facing){
     if(e.slot*facing>0)e.releaseSlot()
     if(!e.busy)e.facing=facing
    }
   }
   const prior=e.brain.adaptation
   const due=enabled&&e.brain.sample(e,p,shots,this.time,this.bound(e),this.rng)
   if(prior!==e.brain.adaptation)e.releaseSlot()
   if(e.naturalCast&&(!valid||e.lock||!e.effects.canAttack)){e.play('idle','Idle');e.naturalReason='Interrupted'}
   if(e.skill){this.advanceSkill(e,p,valid);continue}
   e.rebindAfterSkill()
   if(e.switching){
    e.advanceSwitch()
    e.queueRepair(ms-beforeCommit)
    if(e.switching)continue
   }
   if(power?.channeling||power?.live("kneel"))continue
   if(due&&this.activateEquipment(e))continue
   if(due&&this.tacticalSwitching&&e.tacticalSwitch())continue
   if(!e.lock){
    if(!e.effects.canAttack){
     e.dodgeTime=-1
     if(e.target)e.brain.disengage()
     e.cast=0;e.healing=undefined;e.target=false;e.releaseSlot()
     if(e.attacking||e.action==='guard'||e.clip.loop)e.play('idle','Idle')
    }else if(e.dodgeTime>=0){
     e.dodgeTime+=ms
     if(e.dodgeTime>=tuning.dodgeMs){
      e.dodgeTime=-1;e.play('idle','Idle')
     }else e.vx=e.effects.direction(e.dodgeDir)*tuning.dodgeSpeed*(1+(e.power?.val(57,.3,.375)??0))*e.effects.speed
    }else if(e.cast){
     e.cast=Math.max(0,e.cast-ms)
     const ally=e.healing
     if(!e.cast&&ally?.alive&&!ally.removed&&ally.hp<.7*ally.stats.maxHealth&&Math.abs(ally.x-e.x)<=180){
      const before=ally.hp
     ally.hp=Math.min(ally.stats.maxHealth,ally.hp+.1*ally.stats.maxHealth)
     this.onFeedback?.(ally,'HEAL',ally.hp-before,{heal:ally.hp-before})
      this.skillImpacts.push({x:ally.x,y:-ally.tall*.5,started:this.time,healing:true,owner:e.id})
     }
     if(!e.cast)e.healing=undefined
    }else if(!e.busy){
     const defense=enabled&&e.target&&e.brain.response(e,this.time,this.bound(e))
     if(defense==='Dodge'&&e.loadPenalty.dodge>0&&!e.power?.fortress&&e.spend(tuning.dodgeCost*e.loadPenalty.dodge)){
      e.dodgeDelay=tuning.dodgeMs+tuning.dodgeCooldown
      e.dodgeTime=0;e.power?.roll();e.dodgeDir=e.brain.escape
      e.play('run','Dodge')
     }else if(defense==='Block'||defense==='Perfect Block'){
      e.perfectAttempt=defense==='Perfect Block'
      e.guardDelay=tuning.guardCooldown
      e.play('guard',defense)
     }else if(enabled){
      if(due&&e.weapon&&(e.config.species==='Goblin'||e.config.species==='Orc')){
       const bow=e.weapon==='bow'||e.weapon==='crossbow',ranged=!!e.weapon&&profiles[e.weapon].speed>0
       this.updateGroup(e,this.humanoidReach(e,bow,ranged),ranged)
      }
      if(this.autoSkills&&due&&valid&&e.target&&(!e.brain.threat||e.tier<=2)){
       const gap=Math.abs(e.x-p.x)
       const native=e.config.species==='Slime'?slimeSkills[e.config.profile]:
        e.config.species==='Dragon'?dragonSkills.find(d=>d.action===(gap>295?(e.cycle%2?'attack_fireball':'attack_fire_breath'):
         gap>=145?(gap<=178&&e.cycle%2?'attack_tail':'attack_bite'):gap<92&&e.cycle%2?'attack_stomp':'attack_claw')):undefined
       if(native&&this.requestNatural(e,native,p))continue
      }
      if(this.autoSkills&&due&&valid&&e.target&&!e.cooldown&&e.config.rank!=='Normal'&&(!e.brain.threat||e.tier<=2)){
       const candidates=liveSkills.filter(d=>e.skills.owns(d.id))
       candidates.sort((a,b)=>{
        const score=(d:HumanoidSkill)=>supportPriority(e,d.id)+d.multiplier*10+(p.incapacitated?d.multiplier*e.tier:0)
         +(d.id==='archer.quick_escape'&&Math.abs(p.x-e.x)<34?20:0)
        return score(b)-score(a)
       })
       const choice=candidates.find(d=>this.requestSkill(e,d.id,p))
       if(choice){
        const score=supportPriority(e,choice.id)+choice.multiplier*10+(p.incapacitated?choice.multiplier*e.tier:0)
          +(choice.id==='archer.quick_escape'&&Math.abs(p.x-e.x)<34?20:0)
        if(e.skillDecision)e.skillDecision.score=score
        continue
       }
      }
      this.decide(e,p,ms,due)
     }
     else e.play('idle','Idle')
    }
   }
   // Read a common snapshot. Separation can slow pursuit, never reverse it.
   let pressure=0
   if(e.vx)for(const other of this.list){
    if(other===e||!other.alive)continue
    const delta=e.startX-other.startX
    const spacing=e.radius+other.radius
    if(Math.abs(delta)<spacing)pressure+=(Math.sign(delta)||Math.sign(e.id-other.id))*(1-Math.abs(delta)/spacing)
   }
   e.correction=clamp(pressure,-1,1)*Math.min(18,Math.abs(e.vx)*.3)
   const shift=e.push*Math.min(1,ms/100);e.push-=shift
   const bound=this.bound(e)
   let travel=(e.vx+e.correction)*dt
   if(e.slot&&e.target&&!e.busy&&e.state!=='Retreat'&&e.effects.speed>0){
    const remaining=p.x+e.slot-e.x
    if(travel*remaining>0&&Math.abs(travel)>Math.abs(remaining))travel=remaining
   }
   e.x=clamp(e.x+travel+shift,-bound,bound)
   e.actualVx=dt?(e.x-e.startX)/dt:0
   e.stuckMs=!e.busy&&Math.abs(e.vx)>5&&Math.abs(e.actualVx)<1?e.stuckMs+ms:0
   if(e.stuckMs>=250){e.releaseSlot();e.patrol=e.x>0?-1:1}
   if(e.attacking&&e.active)e.state='Active'
   else if(e.attacking&&e.frame+1>(e.clip.active?.at(-1)?.[1]??Infinity))e.state='Recovery'
   this.animate(e,ms*(e.attacking&&e.action!=='attack_fire_breath'?e.effects.attackSpeed*(e.power?.speed??1)*(e.magicCost||e.weapon==="bow"?1/(e.power?.quick??1):1):1),p,valid&&(this.ai||!!e.naturalCast))
  }
  if(!deferRepairs)this.finishRepairs()
 }
 finishRepairs(){for(const e of this.list)e.finishRepairs()}
}
