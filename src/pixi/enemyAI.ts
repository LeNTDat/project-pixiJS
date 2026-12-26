import type {Enemy} from './enemies.ts'
import type {Fighter,Projectile} from './encounter.ts'
import {shots} from './rules.ts'
import {fly} from './trajectory.ts'

// Tier probabilities gate candidates independently. Only one candidate may win.
export const tiers=[
 {name:'Instinct',delay:800,dodge:0,block:0,perfect:0,counter:0,memory:1000,reserve:0},
 {name:'Basic',delay:600,dodge:0,block:0,perfect:0,counter:0,memory:3000,reserve:0},
 {name:'Tactical',delay:400,dodge:.15,block:.25,perfect:.05,counter:.2,memory:5000,reserve:20},
 {name:'Advanced',delay:250,dodge:.30,block:.45,perfect:.15,counter:.4,memory:8000,reserve:25},
 {name:'Adaptive',delay:150,dodge:.45,block:.65,perfect:.25,counter:.6,memory:15000,reserve:25}
]
export const tuning={
 seenLimit:64,historyLimit:8,urgencyMs:250,rangeMargin:20,plannedRunCost:6,
 guardLead:90,perfectLead:20,dodgeLead:100,dodgeStartup:80,nearDistance:500,fightDistance:130,
 jitter:40,horizon:1.2,capacity:24,decay:12000,repeats:3,commit:200,variation:180,
 dodgeCost:20,dodgeMs:500,dodgeSpeed:115,dodgeCooldown:800,guardCooldown:2800,
 retreatMs:450,retreatCooldown:2000,space:34,lowHP:.3,hitMemory:1500,adaptRange:10,
 hz:{distant:1,near:5,alert:10,fight:20,boss:30},
 weights:{attack:64,opening:32,pressure:10,retreat:78,recover:72,position:55,
  defender:8,limited:12,heavy:12,obstacle:5,closing:10,weak:20,miss:5,hold:45,wait:10,block:84,dodge:80,urgency:20,adapt:15,risk:35,stick:6}
}
export type VisibleSwing={id:number,heavy:boolean,reach:number,impact:number,recovery:boolean}
type Threat={id:string,kind:string,eta:number,side:number}
type Choice='Block'|'Perfect Block'|'Dodge'
type Entry={kind:string,at:number}
type Scores={attack:number,block:number,dodge:number,reposition:number,retreat:number,recovery:number}
const empty=():Scores=>({attack:0,block:0,dodge:0,reposition:0,retreat:0,recovery:0})
const w=tuning.weights

// Estimate intersections from the current visible projectile only. fly mutates its argument.
export function intercept(e:Enemy,p:Projectile){
 if(p.owner!=='player'||(e.x-p.x)*p.vx<0)return Infinity
 const seconds=Math.min(tuning.horizon,p.lifetime)
 if(seconds<=0||Math.abs(p.x-e.x)>Math.abs(p.vx)*seconds+e.tall)return Infinity
 let eta=Infinity
 for(const b of e.boxes){
  const hit=fly({x:p.x,y:p.y,vx:p.vx,vy:p.vy,gravity:p.gravity},seconds,b,shots[p.kind].radius)
  if(hit!==false)eta=Math.min(eta,seconds*hit*1000)
 }
 return eta
}

export class Brain {
 next=0
 decisions=0
 intention='Idle'
 previous='Idle'
 reason='No target'
 until=0
 scores=empty()
 threat?:Threat
 threats=0
 pending?:{id:string,action:Choice,at:number}
 delay=0
 block=false
 dodge=false
 escape=0
 lastX?:number
 lastSeen=-Infinity
 velocity=0
 memory:Entry[]=[]
 history:Entry[]=[]
 private seen=new Map<string,{at:number,delay:number}>()
 private priorGuard=false
 private priorRoll=false
 private priorJump=false
 private lastSwing=-1
 private opening=-1
 private counterAt=Infinity
 private varyUntil=0
 private variedCycle=-1
 private observation=-Infinity
 private retreatReady=0
 private cueAt=Infinity
 private previousX=0
 adaptation=0
 outcome=''
 lastMiss=-Infinity
 private phase=0
 constructor(id:number){this.phase=(id*.61803398875)%1}
 resetMemory(){
  this.memory.length=this.history.length=0
  this.adaptation=0
  this.lastX=undefined
  this.lastSeen=-Infinity
  this.counterAt=Infinity
  this.varyUntil=0
  this.outcome=''
  this.lastMiss=-Infinity
 }
 disengage(){
  this.pending=this.threat=undefined
  this.threats=0
  this.counterAt=Infinity
  this.block=this.dodge=false
  this.until=0
  this.next=0
  this.observation=-Infinity
  const x=this.lastX,at=this.lastSeen
  this.resetMemory()
  this.lastX=x;this.lastSeen=at
  this.scores=empty()
 }
 dispose(){this.disengage();this.resetMemory();this.seen.clear()}
 choose(intent:string,reason:string,now:number){
  if(intent!==this.intention){
   this.previous=this.intention
   this.intention=intent
   if(this.history.length===tuning.historyLimit)this.history.shift()
   this.history.push({kind:intent,at:now})
  }
  this.reason=reason
  return intent
 }
 private note(kind:string,now:number){
  if(this.memory.length>=tuning.capacity)this.memory.shift()
  this.memory.push({kind,at:now})
 }
 repeated(kind:string){
  let count=0
  for(const item of this.memory)if(item.kind===kind)count++
  return count>=tuning.repeats
 }
 private perceive(e:Enemy,p:Fighter,projectiles:readonly Projectile[],now:number,rng:()=>number){
  const tier=e.tier,profile=tiers[tier-1],s=p.swing
  if(this.observation> -Infinity&&now>this.observation)this.velocity=(p.x-this.previousX)*1000/(now-this.observation)
  this.previousX=p.x
  this.observation=now
  this.lastX=p.x
  this.lastSeen=now
  while(this.memory.length&&now-this.memory[0].at>=tuning.decay)this.memory.shift()
  if(!p.incapacitated)this.disabledAt=Infinity
  else if(this.disabledAt===Infinity)this.disabledAt=now+profile.delay
  const guarding=p.guard!=='none',rolling=p.rollMs>=0,jumping=p.y<0
  if(tier===5){
   if(guarding&&!this.priorGuard)this.note('guard',now)
   if(rolling&&!this.priorRoll)this.note('roll',now)
   if(jumping&&!this.priorJump)this.note('jump',now)
   if(s&&s.id!==this.lastSwing)this.note(s.heavy?'heavy':'light',now)
  }
  this.priorGuard=guarding;this.priorRoll=rolling;this.priorJump=jumping
  this.lastSwing=s?.id??-1
  if(s?.recovery&&s.id!==this.opening){
   this.opening=s.id
   this.counterAt=tier>=3&&rng()<profile.counter?now+profile.delay:Infinity
  }else if(!s?.recovery)this.counterAt=Infinity

  let threat:Threat|undefined
  this.threats=0
  if(s&&!s.recovery&&(e.x-p.x)*p.facing>=0&&Math.abs(e.x-p.x)<=s.reach+e.radius&&p.y>=-e.tall){
   threat={id:'m'+s.id,kind:s.heavy?'heavy':'light',eta:s.impact,side:Math.sign(p.x-e.x)}
   this.threats++
  }
  if(tier>=3)for(const shot of projectiles){
   const eta=intercept(e,shot)
   if(!Number.isFinite(eta))continue
   this.threats++
   const id='p'+shot.id
   if(!threat||tier>=4&&eta<threat.eta)threat={id,kind:shot.kind,eta,side:Math.sign(shot.x-e.x)}
  }
  if(this.pending?.id!==threat?.id)this.pending=undefined
  this.threat=threat
  if(threat&&!this.seen.has(threat.id)){
   if(this.seen.size>=tuning.seenLimit)this.seen.delete(this.seen.keys().next().value!)
   this.delay=profile.delay+Math.floor(rng()*tuning.jitter)
   this.seen.set(threat.id,{at:now,delay:this.delay})
   this.cueAt=now+this.delay
   if(tier===5&&threat.id.startsWith('p'))this.note('ranged',now)
  }
  if(threat){
   const observed=this.seen.get(threat.id)!
   this.delay=observed.delay
   this.cueAt=observed.at+observed.delay
  }
  this.adaptation=tier!==5?0:this.repeated('ranged')?-tuning.adaptRange:
   this.repeated('light')||this.repeated('heavy')?tuning.adaptRange:0
 }
 private legal(e:Enemy,bound:number){
  const front=!this.threat||this.threat.side*e.facing>=0
  const human=e.config.species==='Goblin'||e.config.species==='Orc'
  const free=e.tier>=3&&!e.busy&&e.effects.canAttack&&e.stamina>0&&Math.abs(e.push)<.1
  this.block=free&&front&&e.shield&&!!e.guardVisual.atlas.states.guard&&!e.guardDelay
  // Advance through ranged pressure only if the full step ends outside melee overlap.
  const step=tuning.dodgeMs*tuning.dodgeSpeed/1000
  const forward=e.tier>=4&&e.weapon!=='bow'&&e.weapon!=='crossbow'&&this.threat?.id.startsWith('p')&&
   ((this.lastX??e.x)-e.x)*e.facing>step+Math.max(e.range,tuning.space)
  this.escape=forward?e.facing:-e.facing
  this.dodge=free&&human&&!e.power?.fortress&&!e.effects.rooted&&!e.dodgeDelay&&e.loadPenalty.dodge>0&&e.stamina>=tuning.dodgeCost*e.loadPenalty.dodge&&
   bound-e.x*this.escape>=step
 }
 // One eligibility draw per opportunity, even if neither defense is selected.
 private defend(e:Enemy,now:number,rng:()=>number){
  const t=this.threat
  if(e.busy||!t||this.pending||this.seen.get(t.id)?.at!==now||e.tier<3)return
  const profile=tiers[e.tier-1]
  const urgent=w.urgency/(1+t.eta/tuning.urgencyMs)
  const heavy=t.kind==='heavy',risk=e.stamina<=(heavy?30:10)
  const adapt=e.tier===5&&this.repeated('heavy')&&heavy
  const scores=this.scores
  const guard=e.guardVisual.atlas.states.guard
  const guardStartup=guard?guard.ms.slice(0,(guard.guardActivation??1)-1).reduce((a,b)=>a+b,0):0
  const projectile=t.id.startsWith('p')
  if(this.block&&(!projectile||t.eta>this.delay+guardStartup)&&rng()<profile.block)scores.block=w.block+urgent+(this.dodge?0:w.limited)+(e.config.profile==='Defender'?w.defender:0)-(risk?w.risk:0)
  if(this.dodge&&(!projectile||t.eta>this.delay+tuning.dodgeStartup)&&rng()<profile.dodge)scores.dodge=w.dodge+urgent+(heavy||risk?w.heavy:0)+(adapt?w.adapt:0)
  if(!scores.block&&!scores.dodge)return
  const action=scores.dodge>scores.block?'Dodge':rng()<profile.perfect?'Perfect Block':'Block'
  const startup=action==='Dodge'?tuning.dodgeStartup:guardStartup
  const lead=action==='Perfect Block'?tuning.perfectLead:action==='Block'?tuning.guardLead:tuning.dodgeLead
  this.pending={id:t.id,action,at:Math.max(this.cueAt,now+t.eta-startup-lead)}
 }
 // Called on the simulation clock. Only sample and score at scheduled points.
 sample(e:Enemy,p:Fighter,shots:readonly Projectile[],now:number,bound:number,rng:()=>number){
  if(!e.target){
   if(this.lastX!==undefined&&now-this.lastSeen>=tiers[e.tier-1].memory)this.lastX=undefined
   if(now>=this.next){
    this.decisions++
    this.next=now+1000/(Math.abs(p.x-e.x)<tuning.nearDistance?tuning.hz.near:tuning.hz.distant)
    this.choose(e.homeward?'Return':e.state==='Patrol'?'Patrol':'Idle','No valid target',now)
   }
   return false
  }
  const fresh=this.observation===-Infinity
  const due=now>=this.next||fresh
  if(!due&&!(this.pending&&now>=this.pending.at))return false
  const hz=tuning.hz
  const rate=e.config.rank==='Boss'?hz.boss:Math.abs(e.x-p.x)<=Math.max(tuning.fightDistance,e.range+tuning.rangeMargin)?hz.fight:hz.alert
  if(due){
   this.decisions++
   const period=1000/rate
   this.next=fresh?now+period*(.5+this.phase):this.next+period
   if(this.next<=now)this.next=now+period
  }
  this.perceive(e,p,shots,now,rng)
  this.legal(e,bound)
  if(!this.pending&&!e.busy){
   const a=this.scores
   a.attack=a.block=a.dodge=a.reposition=a.retreat=a.recovery=0
  }
  this.defend(e,now,rng)
  if(this.pending&&this.threat?.id.startsWith('p')&&now>=this.cueAt){
   // The corridor shortens while approaching. Do not delay past the new impact.
   const guard=e.guardVisual.atlas.states.guard
   const startup=this.pending.action==='Dodge'?tuning.dodgeStartup:
    guard.ms.slice(0,(guard.guardActivation??1)-1).reduce((a,b)=>a+b,0)
   const lead=this.pending.action==='Perfect Block'?tuning.perfectLead:tuning.guardLead
   this.pending.at=Math.min(this.pending.at,Math.max(now,now+this.threat.eta-startup-lead))
  }
  if(e.busy||Math.abs(e.push)>=.1||!e.effects.canAttack)this.pending=undefined
  return due
 }
 response(e:Enemy,now:number,bound:number){
  const pending=this.pending
  if(!pending||now<pending.at)return
  this.pending=undefined
  this.legal(e,bound)
  if(this.threat?.id!==pending.id||!(pending.action==='Dodge'?this.dodge:this.block))return
  this.choose(pending.action,'Delayed response to '+this.threat.kind,now)
  return pending.action
 }

 evaluate(e:Enemy,p:Fighter,now:number,bound:number,cost:number,mana:number,inRange:boolean,rng:()=>number){
  const tier=e.tier,ratio=e.stamina/e.stats.maxStamina
  const affordable=e.stamina>=cost&&e.mp>=mana
  const ready=inRange&&affordable&&!e.cooldown
  const moving=inRange?'Maintain Distance':'Approach'
  if(tier<3){
   if(tier===2&&now>=this.cueAt&&this.threat?.kind==='heavy'&&!e.effects.rooted&&bound+e.x*e.facing>tuning.space&&now>=this.retreatReady){
    this.until=now+tuning.commit
    this.retreatReady=now+tuning.retreatCooldown
    return this.choose('Retreat','Step back from a visible wind-up',now)
   }
   if(this.intention==='Retreat'&&now<this.until)return this.intention
   if(ready)return this.choose('Attack',tier===1?'Instinct: target in reach':'Basic: affordable strike',now)
   if(!affordable&&(tier===2||inRange))return this.choose('Recover','Insufficient resources',now)
   return this.choose(moving,inRange?'Attack cooldown':'Close to weapon range',now)
  }
  const slot=e.slot||-e.facing*e.range
  const room=bound+e.facing*e.x
  const retreat=room>=tuning.space&&!e.effects.rooted&&(now>=this.retreatReady||this.intention==='Retreat'&&now<this.until)
  const danger=this.threat&&now>=this.cueAt
  const opening=now>=this.counterAt||p.incapacitated&&now>=this.disabledAt
  const reserve=tiers[tier-1].reserve+(tier>=4&&e.regenDelay&&cost>=20?tuning.plannedRunCost:0)
  const conserve=e.stamina<cost+reserve||ratio<.25
  const hurt=e.hp/e.stats.maxHealth<tuning.lowHP&&now-e.lastHit<tuning.hitMemory
  const defensive=tier===5&&(this.repeated('guard')||this.repeated('roll'))
  const closing=(p.x-e.x)*this.velocity<0
  const score=this.scores
  if(tier===5&&ready&&this.variedCycle!==e.cycle){
   this.variedCycle=e.cycle
   this.varyUntil=now+rng()*tuning.variation*(defensive?2:1)
  }
  const rangedPressure=tier===5&&this.repeated('ranged')
  const adverse=tier>=4&&danger&&(!opening||this.threats>1)&&(!rangedPressure||inRange)
  if(rangedPressure&&!inRange&&e.weapon!=='bow'&&e.weapon!=='crossbow'&&!this.pending&&!conserve)
   score.reposition=w.position+w.adapt
  const hold=this.pending&&now>=this.cueAt
  if(ready&&!hold){
   score.attack=Math.max(1,w.attack+(opening?w.opening:0)+(ratio>=.75?w.pressure:0)
    -(ratio<.5&&cost>=20?w.weak:0)-(conserve?w.risk:0)-(adverse?w.risk:0)
    -(defensive&&this.priorGuard?w.adapt:0)-(this.outcome==='Miss'?w.miss:0))
  }
  const tired=conserve||!affordable
  if(tired||e.cooldown||adverse||hold||now<this.varyUntil)score.recovery=tired?w.recover:inRange?w.hold:w.wait
  if(retreat&&(tired||hurt&&!rangedPressure||adverse||now<this.until&&this.intention==='Retreat')){
   score.retreat=w.retreat+(hurt?10:0)+(closing?5:0)+((e.weapon==='bow'||e.weapon==='crossbow')?8:0)
  }
  if(!inRange&&!e.effects.rooted)score.reposition=Math.max(score.reposition,w.position)+(e.correction?w.obstacle:0)+(Math.abs(slot)>100&&closing?w.closing:0)
  if(this.intention==='Retreat'&&now<this.until&&retreat)score.retreat+=w.stick
  if(opening&&ready&&!hold&&score.attack>=score.recovery&&score.attack>=score.retreat)
   return this.choose('Attack','Exploit visible opening',now)
  if(hold)return this.choose('Maintain Distance','Timing defense',now)
  if(this.intention==='Recover'&&now<this.until&&!opening&&!adverse&&score.recovery>0)return this.intention
  if(score.retreat>Math.max(score.attack,score.recovery,score.reposition)){
   if(this.intention!=='Retreat'){
    this.until=now+tuning.retreatMs
    this.retreatReady=this.until+tuning.retreatCooldown
   }
   return this.choose('Retreat',hurt?'Recent damage':'Create recovery space',now)
  }
  if(score.recovery>=Math.max(score.attack,score.reposition)&&score.recovery>0){
   if(this.intention!=='Recover')this.until=now+tuning.commit
   return this.choose('Recover',tired?'Reserve stamina or mana':'Avoid trade or wait for cooldown',now)
  }
  if(score.attack&&now>=this.varyUntil)
   return this.choose('Attack',opening?'Exploit visible opening':'Affordable strike in range',now)
  if(!inRange)return this.choose(Math.abs(p.x-e.x)>e.range?'Approach':'Reposition','Move to preferred attack position',now)
  return this.choose('Maintain Distance',now<this.varyUntil?'Vary attack timing':'Hold range',now)
 }
 private disabledAt=Infinity
}

