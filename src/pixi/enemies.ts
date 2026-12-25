import {Brain,tiers,tuning} from './enemyAI.ts'
import data from '../assets/enemies/clips.json' with {type:'json'}
import {enemyStats,kits,colors,classes,pressure,resist,overflow,type Spawn} from './enemyStats.ts'
import {Effects} from './status.ts'
import {elements,type Channels} from './elements.ts'
import {profiles,weighted,guards,type Weapon} from './arsenal.ts'
import {clamp,dodging,sweptBlade,type Attack,type Box,type Blade} from './rules.ts'
import type {Fighter,Projectile} from './encounter.ts'

type Pose={bounds:number[],bodyRoot:number[],head?:number[],mouth?:number[],chest?:number[],weaponGrip?:number[],suggestedCircle?:number[],projectileOrigin?:number[]}
type Clip={ms:number[],totalMs:number,loop:boolean,poses:Pose[],active?:number[][],groundImpact?:number,projectileRelease?:number,guardActivation?:number,hold?:number[],sheets:{file:string,first:number,count:number}[]}
type Atlas={anchor:number[],width:number,height:number,states:Record<string,Clip>}
const atlases:Record<string,Atlas>=data
export const weapons={sword:'melee_1h',heavy:'great_axe',smash:'great_hammer',bow:'bow'} as const
const attacks={sword:'attack_slash',heavy:'attack_heavy',smash:'ground_smash',bow:'attack_bow'}
const height={Slime:36,Goblin:62,Orc:111,Dragon:223}
export const naturalPressure:Record<string,number>={attack_body_slam:5,attack_jump:8,attack_spit:3,attack_elastic:7,attack_bite:25,attack_claw:20,attack_tail:30,attack_stomp:40,attack_fire_breath:3}
export type Strike={source:Enemy,action:string,x:number,y:number,raw:number,cost:number,ranged:boolean}
export type Death={id:number,config:Spawn,x:number,developer:boolean}
const overlap=(a:Box,b:Box)=>a.x<=b.x+b.w&&a.x+a.w>=b.x&&a.y<=b.y+b.h&&a.y+a.h>=b.y
export class Enemy{
 readonly id:number
 brain:Brain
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
  this.releaseSlot()
  this.target=false
  this.homeward=false
 }
 readonly config:Spawn
 readonly home:number
 readonly atlas:Atlas
 readonly key:string
 readonly stats:ReturnType<typeof enemyStats>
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
  if(!tiers[this.tier-1])throw Error('Invalid AI tier')
  this.x=this.home=x
  this.stats=enemyStats(c.species,c.profile,c.level,c.rank)
  const human=c.species==='Goblin'||c.species==='Orc'
  if(!kits(c.species,c.profile).includes(c.kit)||human&&!classes.includes(c.profile)||c.species==='Dragon'&&(!developer||c.profile!=='Fire Dragon'))throw Error('Unavailable enemy artwork')
  const name=c.species.toLowerCase()
  this.atlas=atlases[human?name+'-'+c.kit:name]
  this.key=c.species==='Slime'?c.profile.toLowerCase():human?name+'-'+c.kit:name
  this.hp=this.stats.maxHealth
  this.mp=this.stats.maxMana
  this.stamina=this.stats.maxStamina
 }
 get clip(){return this.atlas.states[this.action]}
 get pose(){return this.clip.poses[this.frame]}
 get tall(){return height[this.config.species]}
 get weapon(){return this.config.kit==='natural'?undefined:weapons[this.config.kit]}
 get alive(){return this.hp>0&&!this.removed&&this.ready}
 get exhausted(){return this.alive&&this.stamina===0&&!this.lock}
 get attacking(){return this.action.startsWith('attack_')||this.action==='ground_smash'}
 get guarding(){return this.action==='guard'&&this.frame+1>=(this.clip.guardActivation??99)&&this.frame+1<=(this.clip.hold?.[1]??0)}
 get busy(){return this.dodgeTime>=0|| !this.clip.loop||!!this.cast||!!this.lock}
 get name(){return this.config.species==='Dragon'?this.config.profile:this.config.species==='Slime'?this.config.profile+' Slime':this.config.species+' '+this.config.profile}
 get damage(){
  const s=this.stats,w=this.weapon
  if(w)return weighted(w,s.attributes)*s.damage+profiles[w].base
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
  if(!tip)return
  const t=this.local(tip),r=tip[2]
  if(this.action==='attack_fire_breath')return {x:t.x-(this.facing<0?208:0),y:t.y-22,w:208,h:85}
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
  if(this.alive&&this.config.profile==='Black'&&actual>0)this.hp=Math.min(this.stats.maxHealth,this.hp+actual*.1)
 }
}

export class EnemyManager{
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
    const config:Spawn=this.rng()<.5
     ?{species:'Slime',profile:colors[Math.floor(this.rng()*colors.length)],kit:'natural',level:1,rank:'Normal'}
     :{species:'Goblin',profile:'Warrior',kit:'sword',level:1,rank:'Normal'}
    this.spawn(config,x)
    this.spawnDelay=5000
    return
   }
  }
  this.spawnDelay=500
 }
 ai=true
 rng:()=>number=Math.random
 prepare?:(e:Enemy)=>Promise<void>
 onDeath: (event:Death)=>void=()=>{}
 onRemove:(id:number)=>void=()=>{}
 onStrike:(attack:Strike)=>void=()=>{}
 spawn(c:Spawn,x:number,dev=false){
  const e=new Enemy(this.next++,c,x,dev)
  e.facing=x>this.playerX?-1:1
  e.patrol=e.facing
  this.list.push(e)
  if(this.prepare){
   e.ready=false
   this.prepare(e).then(()=>{e.ready=true}).catch(error=>{console.error(error);this.remove(e.id)})
  }
  return e
 }
 remove(id:number){
  const i=this.list.findIndex(e=>e.id===id)
  if(i<0)return
  const [e]=this.list.splice(i,1);e.removed=true;e.brain.dispose();e.target=false;e.releaseSlot()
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
 private die(e:Enemy){
  if(e.action==='death')return
  e.hp=e.vx=e.push=e.lock=e.cast=0;e.target=false;e.healing=undefined;e.effects.clear()
  e.releaseSlot()
  e.brain.dispose();e.dodgeTime=-1
  e.play('death','Death')
  this.onDeath({id:e.id,x:e.x,config:{...e.config},developer:e.developer})
 }
 private seen=new WeakMap<Attack,Set<number>>()
 resetHits(a:Attack){this.seen.delete(a)}
 swing(a:Attack,from:Blade,to:Blade,w:Weapon){
  if(!this.incoming)return
  for(const e of this.list)if(e.alive&&e.boxes.some(b=>sweptBlade(from,to,b)))this.damage(e,a,w,to.hand.x)
 }
 damage(e:Enemy,a:Attack,w:Weapon,origin:number){
  if(!e.alive||!this.incoming||a.owner!=='player')return
  const seen=this.seen.get(a)??new Set<number>()
  if(seen.has(e.id))return
  this.seen.set(a,seen);seen.add(e.id)
  if(a.accuracy!==undefined&&this.rng()*100>=a.accuracy)return
  if(dodging(e.dodgeTime,e.stats)){e.brain.outcome='Dodge';return}
  const front=(origin-e.x)*e.facing>=0
  const guard=e.guarding&&front
  if(guard&&e.perfectAttempt&&e.frame+1===e.clip.guardActivation&&e.elapsed<80){e.brain.outcome='Perfect Block';return}
  if(guard)e.brain.outcome='Block'
  const s=e.stats,crit=this.rng()*100<(a.criticalChance??0)?(a.criticalDamage??150)/100:1
  const cost=e.immunity||e.lock||a.secondary&&a.secondary!=='Returning Blade'&&a.secondary!=='Multishot'&&a.secondary!=='Arcane Echo'?0:pressure[w]
  const {remaining,ratio,broken}=overflow(e.stamina,cost)
  const channels:Channels={}
  let total=0
  for(const key of ['physical',...elements] as const){
   const raw=((a.type===key?a.raw:0)+(a.channels?.[key]??0))*crit
   if(!raw)continue
   const amount=key==='physical'?raw*100/(100+s.physicalDefense*(1-(a.penetration??0))):resist(raw,s.res[key]-(key==='electric'&&e.effects.active('wet')?20:0))
   const reduction=guard?(key==='physical'?guards.shield.physical:guards.shield.elemental):0
   channels[key]=amount*(1-reduction*(1-ratio));total+=channels[key]!
  }
  e.hp=Math.max(0,e.hp-Math.round(total));e.lastHit=this.time;e.hpDelay=5000
  if(!e.hp){this.die(e);return}
  e.effects.hit(channels,a.buildup)
  e.stamina=remaining
  if(cost)e.regenDelay=1000
  if(e.lock)return
  e.push=Math.sign(e.x-origin)*(a.power??0)*100/(100+s.knockbackResistance)*(guard?.5:1)
  if(broken){
   e.dodgeTime=-1;e.brain.pending=undefined
   e.lock=guard?s.guardBreak:s.stagger;e.cast=0;e.healing=undefined
   e.play(e.atlas.states.stagger?'stagger':'hit_heavy',guard?'Guard Break':'Stagger')
  }else if(!guard&&!e.busy&&!e.reactionDelay){
   e.play(cost>=15?'hit_heavy':'hit_light','Hit Reaction');e.reactionDelay=1400
  }
 }
 healTarget(e:Enemy){
  if(!e.alive||e.config.profile!=='Pink')return
  if(e.hp<.3*e.stats.maxHealth)return e
  let best:Enemy|undefined,ratio=.7
  for(const n of this.list){
   if(n===e||!n.alive||n.config.species!=='Slime'||Math.abs(n.x-e.x)>180)continue
   if(n.hp/n.stats.maxHealth<ratio){best=n;ratio=n.hp/n.stats.maxHealth}
  }
  return best??(e.hp<.7*e.stats.maxHealth?e:undefined)
 }
 private event(e:Enemy,p:Fighter){
  const clip=e.clip,breath=e.action==='attack_fire_breath'
  const ranged=!breath&&clip.projectileRelease===e.frame+1
  const box=e.hitbox
  if(e.hit&&!breath||!ranged&&!box)return
  if(box&&!overlap(box,{x:p.x-12,y:p.y-p.height,w:24,h:p.height}))return
  if(breath){
   if(e.tickAt<250)return
   e.tickAt-=250
  }
  e.hit=true;e.lastAttack=this.time
  const pt=e.local(e.pose.projectileOrigin??e.pose.bodyRoot)
  if(this.outgoing)this.onStrike({source:e,action:e.action,x:ranged?pt.x:e.x,y:pt.y,raw:breath?e.damage*.35:e.damage,
   cost:e.weapon?pressure[e.weapon]:naturalPressure[e.action]??0,ranged})
 }
 private animate(e:Enemy,ms:number,p:Fighter,enabled:boolean){
  const c=e.clip
  // Split the step at authored boundaries. Breath uses accumulated active time.
  while(ms>0){
   const span=Math.min(ms,c.ms[e.frame]-e.elapsed)
   if(enabled&&e.attacking){
    if(e.action==='attack_fire_breath'&&e.active){
     e.tickAt+=span
     if(e.tickAt>=250){this.event(e,p);if(e.tickAt>=250)e.tickAt-=250}
    }else this.event(e,p)
   }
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
      if(!e.hit)e.brain.outcome='Miss'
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
   e.releaseSlot()
  }else if(!e.target&&distance<=leash-8&&Math.abs(p.x-e.x)<=(dragon?Math.max(this.detection,520):this.detection)){
   e.target=true
   e.homeward=false
  }
 }
 // Slots guide movement only. A committed attack keeps its facing through recovery.
 private position(e:Enemy,reach:number,ranged:boolean){
  const limit=this.bound(e)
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
 private decide(e:Enemy,p:Fighter,ms:number,valid:boolean,due:boolean){
  const d=p.x-e.x,gap=Math.abs(d),dir=Math.sign(d)||e.facing
  const s=e.config.species,dragon=s==='Dragon',slime=s==='Slime',bow=e.config.kit==='bow'
  const limit=this.bound(e),home=clamp(e.home,-limit,limit)
  if(Math.abs(e.x-home)<3)e.homeward=false
  if(due&&valid&&!e.healDelay){
   const ally=this.healTarget(e)
   if(ally){e.cast=600;e.healing=ally;e.healDelay=8000;e.play('idle','Healing Pulse');return}
  }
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
    action=attacks[e.config.kit as keyof typeof attacks]
    reach=bow?245:Math.min(s==='Orc'?74:53,profiles[e.weapon!].reach+e.radius-10)
   }
   const heavy=action==='attack_heavy'||action==='ground_smash'||dragon
   const cost=heavy?20:8
   if(dragon)e.range=reach
   else{
    this.position(e,reach,bow||action==='attack_spit')
    const delta=d+e.slot
    const error=Math.abs(delta)
    e.settled=error<=(e.settled?9:2)
    move=Math.sign(delta)
    if(e.settled&&gap>reach){e.settled=false;move=dir}
   }
   // Inside the dead zone separate first. Do not shoot from behind the muzzle.
   const release=bow?e.atlas.states[action].projectileRelease:undefined
   const muzzle=release?e.atlas.states[action].poses[release-1].projectileOrigin:undefined
   const minimum=muzzle?muzzle[0]-e.atlas.anchor[0]:0
   const inRange=gap>Math.max(5,minimum)&&gap<=reach&&dir===e.facing
   const mana=action==='attack_fire_breath'?10:0
   const brain=e.brain
   if(due)brain.evaluate(e,p,this.time,limit,cost,mana,inRange,this.rng)
   if(brain.intention==='Attack'&&due&&inRange&&!e.cooldown&&e.mp>=mana&&e.spend(cost)){
    e.mp-=mana
    brain.pending=undefined
    e.play(action,'Attack');e.cycle++;return
   }
   if(brain.intention==='Retreat'&&this.time<brain.until&&limit+e.x*dir>2){
    e.vx=e.effects.direction(-dir)*60*e.stats.movementMultiplier*e.effects.speed
    e.play(e.vx?'walk':'idle','Retreat');return
   }
   // While cooling down there is time to spread out, but never waste a legal
   // strike to reach a slot. Don't move during a pending defensive response.
   const spread=e.cooldown>0&&!dragon&&!e.settled&&!brain.pending&&
    (bow||brain.adaptation!==0||e.slot*dir>0&&this.list.some(n=>n!==e&&n.alive&&Math.abs(n.x-e.x)<e.radius+n.radius))
   if(gap<=5&&e.cooldown&&!spread){e.play('idle','Recovery');return}
   if(inRange&&!spread||brain.intention==='Recover'||brain.intention==='Maintain Distance'&&brain.pending){
    e.play('idle',e.exhausted?'Exhausted':brain.intention==='Recover'?'Recover':'Recovery');return
   }
   run=gap>reach+(e.action==='run'?78:96)&&e.stamina>cost+6+tiers[e.tier-1].reserve
  }
  if(run)e.spend(6*ms/1000)
  if(!e.target)e.facing=move
  e.vx=e.effects.direction(move)*(run?150:60)*(s==='Orc'?.78:slime?.85:1)*e.stats.movementMultiplier*e.effects.speed
  e.play(e.vx?run?'run':'walk':'idle',!e.target?e.homeward?'Return':'Patrol':run?'Run':'Approach')
 }
 step(ms:number,p:Fighter,half:number,valid=true,shots:readonly Projectile[]=[]){
  this.time+=ms;this.playerX=p.x;this.halfWidth=half
  const enabled=this.ai&&!this.paused
  if(this.autoSpawn&&enabled&&valid)this.spawnRandom(ms)
  for(const e of this.list){
   e.startX=e.x
   if(e.alive&&!this.paused)this.track(e,p,enabled&&valid&&e.effects.canAttack)
  }
  for(let i=this.list.length-1;i>=0;i--){
   const e=this.list[i],s=e.stats
   if(!e.ready)continue
   if(!e.alive){this.animate(e,ms,p,false);continue}
   e.hp=Math.max(0,e.hp-e.effects.tick(ms))
   if(!e.hp){this.die(e);continue}
   e.vx=0
   const dt=ms/1000
   e.dodgeDelay=Math.max(0,e.dodgeDelay-ms)
   e.cooldown=Math.max(0,e.cooldown-ms);e.guardDelay=Math.max(0,e.guardDelay-ms)
   e.healDelay=Math.max(0,e.healDelay-ms);e.hpDelay=Math.max(0,e.hpDelay-ms)
   e.immunity=Math.max(0,e.immunity-ms);e.reactionDelay=Math.max(0,e.reactionDelay-ms)
   if(!e.hpDelay)e.hp=Math.min(s.maxHealth,e.hp+s.hpRegenPerSecond*dt*(e.effects.active('burn')?.5:1))
   e.mp=Math.min(s.maxMana,e.mp+s.manaRegenPerSecond*dt)
   if(e.lock){
    e.lock=Math.max(0,e.lock-ms)
    if(!e.lock){e.stamina=s.maxStamina*.3;e.immunity=1500;e.play('idle','Idle')}
   }else{
    e.stamina=Math.min(s.maxStamina,e.stamina+Math.max(0,ms-e.regenDelay)*s.regen/1000)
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
     }else e.vx=e.effects.direction(e.dodgeDir)*tuning.dodgeSpeed*e.effects.speed
    }else if(e.cast){
     e.cast=Math.max(0,e.cast-ms)
     const ally=e.healing
     if(!e.cast&&ally?.alive&&ally.hp<.7*ally.stats.maxHealth&&Math.abs(ally.x-e.x)<=180&&ally.hp<.7*ally.stats.maxHealth)ally.hp=Math.min(ally.stats.maxHealth,ally.hp+.1*ally.stats.maxHealth)
     if(!e.cast)e.healing=undefined
    }else if(!e.busy){
     const defense=enabled&&e.target&&e.brain.response(e,this.time,this.bound(e))
     if(defense==='Dodge'&&e.spend(tuning.dodgeCost)){
      e.dodgeDelay=tuning.dodgeMs+tuning.dodgeCooldown
      e.dodgeTime=0;e.dodgeDir=e.brain.escape
      e.play('run','Dodge')
     }else if(defense==='Block'||defense==='Perfect Block'){
      e.perfectAttempt=defense==='Perfect Block'
      e.guardDelay=tuning.guardCooldown
      e.play('guard',defense)
     }else if(enabled)this.decide(e,p,ms,valid,due)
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
   this.animate(e,ms*(e.attacking&&e.action!=='attack_fire_breath'?e.effects.attackSpeed:1),p,valid&&this.ai)
  }
 }
}
