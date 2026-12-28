import type {VisibleSwing} from './enemyAI.ts'
import {EnemyManager,type Enemy,type Strike} from './enemies.ts'
import {PowerState} from './powers.ts'
import {launch,fly} from './trajectory.ts'
import {ballistics} from './balance.ts'
import {Stamina} from './stamina.ts'
import {SealAura,type SealEffect} from './seals.ts'
import {derivePlayer,naturalStaminaRate,resourceLevelBonus} from './playerResources.ts'
import {Effects,type Command} from './status.ts'
import {profile,spells} from './elements.ts'
import {effectiveAttributes} from './equipmentData.ts'
import type {WearEvent} from './inventory.ts'
import { profiles, weighted, type Weapon } from './arsenal.ts'
import { shieldCovers, unit } from './aim.ts'
import { knockback, gameplayDefaults } from './balance.ts'
import { withProfile, offense, attributes, clamp, derive, dodging, melee, resolve, shots, sweptBlade } from './rules.ts'
import type { Attack, Blade, Box, GuardItem, Owner, Point, Shot, Stats } from './rules.ts'

export const trainingDefaults = {
  player: { ...attributes }, dummy: { ...attributes },
  hp: null as number | null, physical: null as number | null, profiles:{player:profile(),dummy:profile()},
  position: 110, interval: 2400, warning: 700, mode: 'passive' as 'passive' | Shot,
}
export type Training = typeof trainingDefaults
export function dummyStats(config: Training) {
  const stats = derive(config.dummy)
  return { ...stats, maxHealth: config.hp ?? stats.maxHealth,
    physicalDefense: config.physical ?? stats.physicalDefense,
    ...config.profiles.dummy }
}
export const heavyGuard={perfectMs:150,durationMs:900,cooldownMs:3000} as const
export class GuardWindow {
  start = -Infinity
  end = -Infinity
  ready = 0
  activate(now: number, windowMs: number, cooldown: number) {
    if (now < this.ready || this.end > now) return
    this.start = now
    this.end = now + windowMs
    this.ready = now + cooldown
  }
  release() { this.end = -Infinity }
  reset() { this.release(); this.ready = 0 }
  active(time: number) { return time >= this.start && time < this.end }
}
export type Fighter = Point & { swing?:VisibleSwing,incapacitated?:boolean, aim?: Point, arc?: number, facing: number, rollMs: number, guard: GuardItem, defense?: { item: GuardItem, window: GuardWindow, now: number, holdAt: number, heavy?: (perfect:boolean,offset:number)=>void, consumed?:boolean }, height: number }
export type Projectile = Attack & Point & { source?:Enemy, material?:string, returnScale?:number, kind: Shot, vx: number, vy: number, gravity?:number, lifetime: number }
export type Feedback = { id: number, target: Owner, message: string }
export const initialVitals = (config: Training) => ({
  health: derive(config.player).maxHealth, mana: derive(config.player).maxMana,
  dummyHealth: dummyStats(config).maxHealth,
})
export function body(p: Fighter): Box {
  return { x: p.x - 12, y: p.y - p.height, w: 24, h: p.height }
}
export function targetBox(x: number): Box {
  return { x: x - 17, y: -87, w: 34, h: 87 }
}

export class Encounter {
  enemies=new EnemyManager()
  private hand:Weapon='melee_1h'
  private enemyAttack(event:Strike, player:Fighter){
    const {source,x,y,raw,ranged,action}=event
    if(!this.vitals.health||!source.alive)return
    const attack:Attack={owner:'dummy',id:++this.sequence,hit:new Set(),raw,type:event.element??source.stats.type,
      effectRevision:source.effectRevision,
      criticalChance:source.stats.criticalChance,criticalDamage:source.stats.criticalDamage,
      power:action==='warrior.shield_bash'?8:source.stats.attributes.STR*.5+(event.element==='wind'?10:5),accuracy:ranged&&!event.element?source.stats.rangedAccuracy:undefined}
    if(source.gearBonus){
      attack.channels=source.stats.extra
      attack.power=(attack.power??0)+(source.gearBonus.mods.knockback??0)
    }
    const mods=source.config.modifiers??[]
    if(mods.includes('EM01')&&attack.type==='physical')attack.raw*=1.2
    if(mods.includes('EM03')&&source.hp<source.stats.maxHealth*.3)attack.raw*=1.3
    if(mods.includes('EM05'))attack.penetration=.2
    const elementalMods=['earth','fire','water','ice','wind','electric'] as const
    for(const [index,element] of elementalMods.entries())if(mods.includes('EM'+(13+index))){
     attack.channels={...attack.channels,[element]:(attack.channels?.[element]??0)+attack.raw*.2}
    }
    const effect=event.action==="poison_pool_tick"?undefined:source.power
    let repeat=false
    if(effect){
     effect.x=source.x
     const shot=action==='attack_crossbow'?'crossbow':action==='attack_bow'?'bow':
      action==='attack_throw'?'shuriken':source.magicCost?(source.weapon==='staff'||source.weapon==='staff_1h'?source.weapon:'wand'):undefined
     effect.attack(attack,shot)
     const skill=source.skill
     if(skill&&skill.definition.mp>0&&!skill.powerReleased){
      skill.powerReleased=true
      repeat=ranged&&effect.cast(attack)
      if(!ranged)effect.cast(attack)
     }else if(!skill&&source.magicCost&&ranged&&action===source.attackProfile)repeat=effect.cast(attack)
    }
    if(event.humanoid)attack.staminaDamage=event.cost
    const token=source.skill??source.actionWear
    const equipmentAttack=action!=='poison_pool_tick'&&action!=='warrior.shield_bash'&&!!source.weapon
    if(!ranged){
      const hit=this.contact(attack,'player',player,0,{x,y},source)
      if(hit?.damage&&equipmentAttack&&!source.magicCost)source.wear('weapon',token)
      return
    }
    const kind=action==='attack_bow'?'bow':action==='attack_crossbow'?'crossbow':action==='attack_throw'?'shuriken':(action==='attack_magic_2h'||action==='attack_fireball')?'staff':source.weapon==='staff_1h'?'staff_1h':'wand'
    if(source.magicCost)source.magicLog.projectiles++
    if(event.skill){
      const {angle,hit,range,last}=event.skill
      this.shots.push({...attack,hit,source,kind,x,y,explosive:event.skill.explosive,
        vx:Math.cos(angle)*480*source.facing,vy:Math.sin(angle)*480,lifetime:range/480})
      if(equipmentAttack&&last!==false)source.wear('weapon',token)
      return
    }
    const gravity=kind==='bow'?ballistics.bow.gravity:0
    // Crossing behind a committed shot cannot reverse the projectile.
    const dx=source.facing*Math.abs(player.x-x)
    const velocity=launch(dx,player.y-player.height*.5-y,shots[kind].speed*(1+(source.gearBonus?.mods.velocity??0)/100),gravity,source.facing)
    const projectile:Projectile={...attack,source,kind,x,y,...velocity,gravity,lifetime:5,returnScale:effect?.val(32,.6,.75)}
    this.shots.push(projectile)
    const copy=(label:string,factor:number,dy=0)=>this.shots.push({...projectile,id:++this.sequence,secondary:label,hit:new Set<Owner>(),
      raw:projectile.raw*factor,channels:Object.fromEntries(Object.entries(projectile.channels??{}).map(([k,v])=>[k,v*factor])),vy:projectile.vy+dy})
    if(repeat&&effect)copy('Arcane Echo',effect.val(33,1,1.25))
    if(kind==='bow'&&effect?.has(27))for(const dy of [-28,28])copy('Multishot',effect.val(27,.4,.5),dy)
    if(equipmentAttack)source.wear('weapon',token)
  }
  stamina=new Stamina()
  effects={player:new Effects(),dummy:new Effects()}
  command({side,key,action}:Command){
    const fx=this.effects[side]
    if(action==='clear')fx.clear()
    else if(side==='player'?this.vitals.health:this.vitals.dummyHealth)fx.build(key,100,action==='activate')
  }
  powers:PowerState
  private hpDelay=0
  private manaDelay=0
  config: Training
  stats: Stats
  target: Stats
  vitals: ReturnType<typeof initialVitals>
  shots: Projectile[] = []
  blade: Blade | null = null
  private strike?: Attack
  private parallelStrike?: Attack
  get hasMeleeWindow(){return !!this.strike}
  private sequence = 0
  private fired = false
  private attack = 0
  private clock = 0
  private rng: () => number
  onFeedback?:(owner:Owner,message:string,damage:number,channels?:Record<string,number>)=>void
  private notify: (result: Feedback) => void
  private previous?: Point
  private bonus:NonNullable<Parameters<typeof derive>[2]>&{seal?:SealEffect;sealId?:string}={criticalChance:0,criticalDamage:0}
  private impulses: {target:Owner,distance:number,age:number}[]=[]
  private displacement=0
  private playerLevel=1
  private sealAura=new SealAura()
  setBonuses(bonus:typeof this.bonus,level=this.playerLevel) {
    this.playerLevel=level
    this.bonus=bonus
    this.stamina.capacity((bonus.mods?.stamina??0)+resourceLevelBonus(level))
    this.stamina.naturalRegenScale=naturalStaminaRate(level)
    this.stamina.auraRegenScale=1+(bonus.seal?.kind==='Recovery'?bonus.seal.staminaRegen:0)
    this.sealAura.equip(bonus.sealId,bonus.seal)
    this.powers.sync(bonus.mods)
    this.stats=withProfile(derivePlayer(this.config.player,level,bonus),this.config.profiles.player,bonus.resistances,bonus.mods)
    this.vitals.health=Math.min(this.stats.maxHealth,this.vitals.health)
    this.vitals.mana=Math.min(this.stats.maxMana,this.vitals.mana)
  }
  // Integrate the difference of a finite ease-out curve, including partial final ticks.
  advancePush(ms:number, playerX:number, halfWidth:number, grounded=true) {
    let dx=0, dummy=0
    for(let i=this.impulses.length-1;i>=0;i--){
      const impulse=this.impulses[i]
      const before=1-impulse.age/knockback.durationMs
      impulse.age=Math.min(knockback.durationMs,impulse.age+ms)
      const after=1-impulse.age/knockback.durationMs
      const step=impulse.distance*(before*before-after*after)
      if(impulse.target==='player')dx+=step
      else dummy+=step
      if(!after)this.impulses.splice(i,1)
    }
    const gap=this.dummyX-playerX
    if(this.enemies.dummy && grounded && Math.abs(gap)>=29 && Math.sign(gap)*(dx-dummy)>Math.abs(gap)-29){
      const ratio=(Math.abs(gap)-29)/Math.abs(dx-dummy)
      dx*=ratio
      dummy*=ratio
    }
    if(dummy) this.displacement=clamp(this.dummyX+dummy,25-halfWidth,halfWidth-25)-this.config.position
    return dx
  }
  dummyX = 0
  aim = -1
  warning = 0

  constructor(config: Training, notify: (result: Feedback) => void, rng = Math.random) {
    this.config = config
    this.stats = {...derive(config.player),...config.profiles.player}
    this.target = dummyStats(config)
    this.vitals = initialVitals(config)
    this.notify = notify
    this.rng = rng
    this.enemies.rng=rng
    this.enemies.onRemove=id=>{this.shots=this.shots.filter(p=>p.source?.id!==id)}
    this.powers=new PowerState(this,rng)
    this.effects.player.durationScale=k=>this.powers.status(k)
    this.powers.emit=e=>{
      if(!this.vitals.dummyHealth)return
      this.contact({id:++this.sequence,owner:'player',type:e.type,raw:e.amount,power:e.push,secondary:e.source,hit:new Set()},'dummy',undefined,0,{x:this.powers.x,y:0})
      if(e.status&&this.vitals.dummyHealth)this.effects.dummy.build(e.status)
    }
  }

  configure(config: Training) {
    if(config.position!==this.config.position) this.displacement=0
    if (config.mode !== this.config.mode || config.interval !== this.config.interval ||
        config.warning !== this.config.warning || config.position !== this.config.position) {
      this.clock = this.warning = 0
    }
    this.config = config
    this.stats = withProfile(derivePlayer(config.player,this.playerLevel,this.bonus),config.profiles.player,this.bonus.resistances,this.bonus.mods)
    this.target = dummyStats(config)
    this.vitals.health = clamp(this.vitals.health, 0, this.stats.maxHealth)
    this.vitals.mana = clamp(this.vitals.mana, 0, this.stats.maxMana)
    this.vitals.dummyHealth = clamp(this.vitals.dummyHealth, 0, this.target.maxHealth)
  }

  reset() {
    this.powers.clearTarget()
    this.stamina.reset()
    this.effects.player.clear();this.effects.dummy.clear()
    this.hpDelay=this.manaDelay=0
    this.displacement=0
    this.impulses.length=0
    this.vitals = initialVitals(this.config)
    this.vitals.health=this.stats.maxHealth
    this.vitals.mana=this.stats.maxMana
    this.shots.length = 0
    this.clock = this.warning = 0
    this.previous = undefined
    this.stop()
  }

  resetDummy() {
    this.powers.clearTarget()
    this.effects.dummy.clear()
    this.displacement=0
    this.impulses=this.impulses.filter(p=>p.target!=='dummy')
    this.vitals.dummyHealth = this.target.maxHealth
    this.clock = this.warning = 0
    this.shots.length = 0
  }

  onReject:(kind:import('./resourceQuote').Rejection)=>void=()=>{}
  onWear:(event:WearEvent)=>void=()=>{}
  private comboId?:number
  private connected=false
  clipSpeed(clip:string|null){
    const key=clip==='bow_draw'?'draw':clip==='crossbow_reload'?'reload':
     clip==='staff_cast'||clip==='wand_cast'?'cast':''
    return 1+(this.bonus.mods?.[key]??0)/100
  }
  get attackSpeed(){return this.powers.speed*(1+(this.bonus.mods?.speed??0)/100)}
  begin(comboId?:number) {
    if(comboId===undefined||comboId!==this.comboId)this.connected=false
    this.comboId=comboId
    this.stop()
    this.fired = false
    this.attack = ++this.sequence
    return this.attack
  }

  stop() {
    this.strike = this.parallelStrike = undefined
    this.otherBlade=this.blade = null
    this.attack = 0
  }

  canCast(kind: Shot) {
    if (this.powers.payable(shots[kind].cost)) return true
    this.onReject('Mana')
    this.notify({ target: 'player', id: this.attack, message: 'LOW MANA' })
    return false
  }

  projectileSpeed(kind:Shot){
    return shots[kind].speed*(1+(this.bonus.mods?.velocity??0)/100)
  }

  release(kind: Shot, origin: Point, facing: number, target?: Point, initial?:{vx:number,vy:number}) {
    if (!this.attack || this.fired || !this.vitals.health) return
    this.fired = true
    if (!this.canCast(kind)) return
    if(shots[kind].cost)this.manaDelay=1500
    this.powers.pay(shots[kind].cost)
    this.spawn(kind, origin, facing, 'player', this.attack, target, initial)
    const p=this.shots.at(-1)!,fx=this.powers
    fx.attack(p,kind)
    const repeat=shots[kind].cost&&fx.cast(p)
    const copy=(source:string,factor:number,dy=0)=>this.shots.push({...p,id:++this.sequence,secondary:source,hit:new Set(),
      raw:p.raw*factor,channels:Object.fromEntries(Object.entries(p.channels??{}).map(([k,v])=>[k,v*factor])),vy:p.vy+dy})
    if(repeat)copy('Arcane Echo',fx.val(33,1,1.25))
    if(kind==='bow'&&fx.has(27))for(const dy of [-28,28])copy('Multishot',fx.val(27,.4,.5),dy)
    this.onWear('weapon')
  }

  private spawn(kind: Shot, origin: Point, facing: number, owner: Owner, id: number, target?: Point, initial?:{vx:number,vy:number}) {
    const stats = owner === 'player' ? this.stats : this.target
    const {cost,base}=shots[kind]
    const m=owner==='player'?this.bonus.mods??{}:{}
    const a=effectiveAttributes(this.config[owner],m)
    const speed=owner==='player'?this.projectileSpeed(kind):shots[kind].speed
    const attack=offense(stats,a,kind)
    const dir = unit(target ? target.x-origin.x : facing, target ? target.y-origin.y : 0, facing)
    const gravity=kind==='bow'||kind==='crossbow'?ballistics[kind].gravity:0
    const velocity=gravity&&initial?initial:gravity&&target?launch(target.x-origin.x,target.y-origin.y,speed,gravity,facing):{vx:dir.x*speed,vy:dir.y*speed}
    this.shots.push({ ...attack,power:attack.power+(m.knockback??0),buildup:m.buildup, ...origin, kind, id, owner, hit: new Set(), lifetime: 5, ...velocity, gravity,
      type: cost ? spells[kind] : 'physical', channels:stats.extra, accuracy: cost ? undefined : stats.rangedAccuracy,
      raw: base*(m.baseScale??1)+weighted(kind,a)+(cost?m.magic??0:(m.physical??0)+(m.ranged??0)) + (cost && owner==='player' ? this.bonus.guard?.magic??0 : 0) })
  }

  openWindow(motion: keyof typeof melee, damageScale=1, pushScale=1, weapon?:Weapon, hits=1,lanes=1,final?:boolean) {
    if (!this.attack || this.strike || !this.vitals.health) return
    const m=this.bonus.mods??{},a=effectiveAttributes(this.config.player,m)
    const attack=offense(this.stats,a,weapon??motion)
    this.hand=weapon??this.bonus.weapon??(motion.startsWith('heavy')?'melee_2h':'melee_1h')
    this.strike = { ...attack, hitShare:1/hits, buildup:(100+(m.buildup??0))/hits-100,power:(attack.power+(m.knockback??0))*pushScale/hits, id: this.attack, hit: new Set(), owner: 'player', type: 'physical',channels:Object.fromEntries(Object.entries(this.stats.extra).map(([key,value])=>[key,value/hits])),
      raw: (weapon ? profiles[weapon].base*(m.baseScale??1)+weighted(weapon,a)+(m.physical??0)+(m.melee??0) : melee[motion] + this.stats.meleeDamageBonus)*damageScale/hits }
    this.powers.attack(this.strike)
    if(final!==undefined)this.strike.final=final
    if(lanes===2)this.parallelStrike={...this.strike,id:++this.sequence,hit:new Set()}
  }

  closeWindow() {
    this.otherBlade=this.blade = null
    this.strike = this.parallelStrike = undefined
  }

  private otherBlade:Blade|null=null
  swing(next: Blade,lane=0,entry?:Blade) {
    if (!this.strike || !this.vitals.health) return
    const strike=lane&&this.parallelStrike?this.parallelStrike:this.strike
    const from=(lane?this.otherBlade:this.blade)??entry??next
    this.enemies.swing(strike,from,next,this.hand)
    if (this.enemies.dummy && sweptBlade(from, next, targetBox(this.dummyX))) this.contact(strike, 'dummy',undefined,0,next.hand)
    if(lane)this.otherBlade=next
    else this.blade = next
  }

  // Incoming melee uses the attacker's side, independent of projectile velocity.
  receiveMelee(attack: Attack, blade: Blade, next: Blade, origin: Point | number, player: Fighter) {
    if (sweptBlade(blade,next,body(player))) this.contact(attack,'player',player,0,typeof origin==='number' ? {x:origin,y:player.y-player.height/2} : origin)
  }

  private contact(attack: Attack, target: Owner, player?: Fighter, ago = 0, origin?: Point, source?:Enemy) {
    const key = target === 'player' ? 'health' : 'dummyHealth'
    if (!this.vitals[key]) return
    const stats = player ? this.stats : this.target
    const incoming = player && origin ? {x:origin.x-player.x,y:origin.y-player.y+player.height/2}
      : 'vx' in attack && 'vy' in attack ? {x:-Number(attack.vx),y:-Number(attack.vy)} : undefined
    const front = player && incoming && shieldCovers(player.facing,
      player.aim ?? {x:player.facing,y:0},incoming,player.arc ?? gameplayDefaults.shieldArc)
    const defense = player?.defense
    const time = (defense?.now ?? 0) - ago
    const timed = defense?.window.active(time)
    const unavailable=defense?.heavy&&(time<defense.window.start||
      time>=defense.window.start+heavyGuard.durationMs||this.stamina.value<=0)
    const item=defense?.consumed||unavailable?'none':!defense?player?.guard:
      timed||time>=defense.holdAt?defense.item:'none'
    const fx=this.effects[target]
    const gear=this.powers
    if(attack.hit.has(target)||attack.owner===target)return
    if(!player&&!attack.secondary)gear.impact(attack)
    let defenseStats=fx.active('wet')?{...stats,res:{...stats.res,electric:stats.res.electric-20}}:stats
    if(player)defenseStats=gear.defend(defenseStats)
    else defenseStats={...defenseStats,physicalDefense:defenseStats.physicalDefense*(1-(attack.penetration??0))*
      (gear.live('break')?1-gear.counts.break*gear.val(3,.05,.0625):1)}
    const sourcePower=source&&attack.effectRevision===source.effectRevision?source.power:undefined
    if(sourcePower?.live('break'))defenseStats={...defenseStats,physicalDefense:defenseStats.physicalDefense*(1-sourcePower.counts.break*sourcePower.val(3,.05,.0625))}
    let profile=attack
    if(source&&!attack.secondary){
      profile={...attack}
      sourcePower?.impact(profile)
      if(profile.penetration)defenseStats={...defenseStats,physicalDefense:defenseStats.physicalDefense*(1-profile.penetration)}
      if(source.config.modifiers?.includes('EM06')&&source.confirmedHits%5===4){
        profile.raw*=1.5
        if(profile.channels)profile.channels=Object.fromEntries(Object.entries(profile.channels).map(([k,v])=>[k,v*1.5]))
      }
    }
    const attempt=(source?.effects??this.effects[attack.owner]).active('blind')?{...profile,accuracy:(profile.accuracy??100)-40}:profile
    const hit = resolve(attempt, target, defenseStats, !!player && dodging(player.rollMs, stats),
      item ?? 'none', !!front, this.rng, timed,this.stamina.value,this.stamina.settings.stGuard*gear.guardCost,defense?.heavy?1:player?this.bonus.mods?.guardScale:1,!!defense?.heavy)
    if (!hit) return
    if(defense?.heavy&&(hit.result==='BLOCK'||hit.result==='GUARD')){
      defense.consumed=true
      const height='y' in attack?Number(attack.y):origin?.y
      defense.heavy(hit.result==='BLOCK',height===undefined?0:height-(player?.y??0)+44)
    }
    if(source)source.brain.outcome=hit.damage?'Hit':hit.result
    if(hit.spent)this.stamina.spend(hit.spent)
    if(player&&attack.staminaDamage&&hit.damage)
      this.stamina.spend(Math.min(this.stamina.value,attack.staminaDamage))
    if(!attack.secondary)gear.start('combat',5000)
    if(player){
      if(hit.result==='DODGE')gear.dodge()
      if(hit.result==='BLOCK'||hit.result==='GUARD')gear.block(hit.result==='BLOCK',hit.result==='BLOCK'?attack.raw:(hit.spent??0)/Math.max(.001,this.stamina.settings.stGuard*gear.guardCost),'vx' in attack)
      if(hit.damage){
        hit.damage=gear.damage(hit.damage,hit.channels,!('vx' in attack),Math.max(0,attack.raw-hit.damage))
        hit.damage=this.sealAura.absorb(hit.damage,this.vitals.health/this.stats.maxHealth,this.enemies.time)
      }
      if(hit.push)hit.push*=gear.rigid?0:(1-gear.val(55,.5,.625))*(gear.m.S3>=4?.7:1)
    }
    const activated:string[]=[]
    if(hit.damage&&hit.channels){
      const previous=fx.meters.filter(m=>m.left).map(m=>m.key)
      const variant=source?.config.profile
      if(variant==='Purple'||variant==='Orange')fx.build(variant==='Purple'?'poison':'bind')
      else {
        fx.hit(hit.channels,attack.buildup)
        if(variant==='Cyan')fx.build('slow')
      }
      if(attack.type==='physical'&&!attack.secondary)source?.absorb(Math.min(hit.damage,this.vitals[key]))
      for(const m of fx.meters)if(m.left&&!previous.includes(m.key)){
        activated.push(m.key.toUpperCase())
        this.notify({target,id:attack.id,message:m.key.toUpperCase()})
      }
    }
    if(player&&hit.damage){
      this.hpDelay=5000
      if(source?.magicCost)source.magicLog.damage++
    }
    if(!player&&hit.damage&&!attack.secondary)gear.hit(attack,Math.min(hit.damage,this.vitals[key]),!!hit.critical,hit.channels??{})
    const beforeHP=this.vitals[key]
    this.vitals[key] = Math.max(0, beforeHP - hit.damage)
    if(source&&player&&hit.damage&&!attack.secondary&&attack.type!=='physical'&&source.magicCost)sourcePower?.start('combat',5000)
    if(source&&player&&hit.damage&&!attack.secondary){
      const actual=Math.min(hit.damage,beforeHP)
      source.confirmedHits++
      sourcePower?.start('combat',5000)
      sourcePower?.hit(profile,actual,!!hit.critical,hit.channels??{})
      if(source.config.profile!=='Black'&&source.config.modifiers?.includes('EM04'))
        source.hp=Math.min(source.stats.maxHealth,source.hp+actual*.05)
    }
    if(player&&hit.damage)gear.survive()
    if(player&&source&&beforeHP&&!this.vitals[key]&&!attack.secondary)sourcePower?.kill()
    if(!player&&!this.vitals[key]&&!attack.secondary)gear.kill()
    if((attack===this.strike||attack===this.parallelStrike)&&hit.damage&&!this.connected){
      this.connected=true
      this.onWear('weapon')
    }
    if(player&&!defense?.heavy&&hit.result==='GUARD'&&hit.spent)this.onWear('shield')
    if(player&&hit.damage)this.onWear('armor')
    if(hit.push && this.vitals[key]){
      const x=player?.x??this.dummyX
      const sign=Math.sign(origin ? x-origin.x : 'vx' in attack ? Number(attack.vx) : 0)
      if(sign)this.impulses.push({target,distance:sign*hit.push,age:0})
    }
    const message = (hit.critical?'CRIT ':'')+hit.result + (hit.damage ? ' −' + hit.damage : '') + (!this.vitals[key] ? ' · KO' : '')
    const result=hit.result==='BLOCK'?'PERFECT BLOCK':hit.result==='GUARD'?'BLOCK':hit.result==='HIT'?'':hit.result
    const caption=[hit.critical?'CRITICAL':'',result,...activated].filter(Boolean).join(' ')
    this.onFeedback?.(target,caption,Math.min(beforeHP,hit.damage),hit.channels)
    this.notify({ target, id: attack.id, message })
    if (!this.vitals[key]) {
      fx.clear()
      this.warning = 0
      if (player) this.stop()
    }
    return hit
  }

  step(ms: number, player: Fighter, halfWidth: number, top: number) {
    if(this.vitals.health)this.powers.tick(ms,player)
    const burn=this.effects.player.remaining('burn')
    const trembling=this.effects.dummy.remaining('trembling')
    const blocked=!this.effects.dummy.canAttack
    for(const side of ['player','dummy'] as const){
      const key=side==='player'?'health':'dummyHealth'
      const fx=this.effects[side]
      // Count the full delay from the last damaging instant, even across a long frame.
      const dotTime=Math.min(ms,Math.max(fx.remaining('poison'),fx.fire?fx.remaining('ignite'):0))
      const parts=this.onFeedback&&fx.dotChannels(ms)
      const raw=fx.tick(ms),damage=side==='player'&&raw?this.sealAura.absorb(this.powers.damage(raw),this.vitals.health/this.stats.maxHealth,this.enemies.time):raw
      if(damage){
        this.onFeedback?.(side,'DOT',Math.min(this.vitals[key],damage),parts)
        this.vitals[key]=Math.max(0,this.vitals[key]-damage)
        if(side==='dummy'&&!this.vitals[key])this.powers.kill()
        if(side==='player'){this.hpDelay=5000+dotTime;this.powers.survive()}
        if(!this.vitals[key]){
          fx.clear()
          if(side==='player')this.stop()
          this.warning=0
          this.notify({target:side,id:++this.sequence,message:'DOT · KO'})
        }
      }
    }
    if(this.vitals.health){
      const v=this.vitals,s=this.stats
      v.health=Math.min(s.maxHealth,v.health+s.hpRegenPerSecond*this.powers.hpRate*(Math.max(0,ms-this.hpDelay)-.5*Math.max(0,Math.min(ms,burn)-this.hpDelay))/1000)
      v.mana=Math.min(s.maxMana,v.mana+s.manaRegenPerSecond*this.powers.mpRate*Math.max(0,ms-this.manaDelay)/1000)
      this.hpDelay=Math.max(0,this.hpDelay-ms)
      this.manaDelay=Math.max(0,this.manaDelay-ms)
    }
    const cfg = this.config
    this.dummyX = clamp(cfg.position+this.displacement, 25 - halfWidth, halfWidth - 25)
    if(this.enemies.list.length||this.enemies.autoSpawn){
      this.enemies.playerHealthRatio=this.vitals.health/this.stats.maxHealth
      this.enemies.onCurse=()=>this.effects.player.build('slow',0,true)
      const vitals=this.vitals
      this.enemies.effectTarget={fighter:player,stats:this.stats,effects:this.effects.player,get hp(){return vitals.health}}
      this.enemies.onStrike=event=>this.enemyAttack(event,player)
      this.enemies.onEquipmentEcho=(source,echo)=>{
        if(!source.alive||!this.enemies.outgoing||!this.vitals.health||Math.abs(player.x-echo.x)>echo.radius)return
        const hit=this.contact({id:++this.sequence,owner:'dummy',type:echo.type,raw:echo.amount,power:echo.push,secondary:echo.source,hit:new Set()},'player',player,0,{x:echo.x,y:player.y-player.height/2},source)
        if(echo.status&&hit?.damage&&this.vitals.health)this.effects.player.build(echo.status)
      }
      this.enemies.step(ms,player,halfWidth,this.vitals.health>0,this.shots,true)
    }else{
      this.enemies.halfWidth=halfWidth
      this.enemies.playerX=player.x
    }
    const box = body(player)
    const dt = ms / 1000
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const p = this.shots[i]
      const incoming=p.owner==='dummy'
      const bounds=incoming?box:targetBox(this.dummyX)
      const offset=incoming&&this.previous?{x:player.x-this.previous.x,y:player.y-this.previous.y}:undefined
      if(incoming && (p.source?!this.enemies.outgoing:!this.enemies.dummy)){this.shots.splice(i,1);continue}
      const seconds=Math.min(dt,p.lifetime),radius=shots[p.kind].radius
      let victim:Enemy|undefined
      let earliest=Infinity
      if(!incoming&&this.enemies.incoming){
        for(const e of this.enemies.list)if(e.alive)for(const b of e.boxes){
          const t=fly({...p},seconds,b,radius)
          if(t!==false&&t<earliest){earliest=t;victim=e}
        }
      }
      const dummyActive=this.enemies.dummy&&this.vitals.dummyHealth>0
      const t=incoming||dummyActive?fly({...p},seconds,bounds,radius,offset):false
      const hit=t!==false&&t<=earliest?t:victim?earliest:false
      const origin=p.x
      const delta=seconds*(hit===false?1:hit)
      p.x+=p.vx*delta;p.y+=(p.vy+(p.gravity??0)*delta/2)*delta;p.vy+=(p.gravity??0)*delta
      if(victim&&(t===false||earliest<t))this.enemies.damage(victim,p,p.kind,origin)
      else if(hit!==false){
        const ago=ms-hit*Math.min(ms,p.lifetime*1000)
        if(incoming&&p.source?.magicCost&&!p.explosive)this.enemies.skillImpacts.push({x:p.x,y:p.y,started:this.enemies.time,owner:p.source?.id})
        if(incoming&&p.explosive){
          // The player is the sole hostile combat target. Collision places the
          // 32px explosion on its hurtbox; the bolt does not deal a second hit.
          this.enemies.skillImpacts.push({x:p.x,y:p.y,started:this.enemies.time,owner:p.source?.id})
          const dx=p.x-clamp(p.x,box.x,box.x+box.w)
          const dy=p.y-clamp(p.y,box.y,box.y+box.h)
          if(dx*dx+dy*dy<=32*32)this.contact(p,'player',player,ago,{x:p.x,y:p.y},p.source)
        }else this.contact(p,incoming?'player':'dummy',incoming?player:undefined,ago,undefined,p.source)
      }
      p.lifetime -= dt
      const returningOwner=incoming?p.source:undefined
      const ownerX=returningOwner?.x??player.x
      const returnScale=incoming&&returningOwner?.alive?p.returnScale??0:incoming?0:this.powers.val(32,.6,.75)
      if(p.kind==='shuriken'&&returnScale&&!p.returning&&(hit!==false||Math.abs(p.x-ownerX)>145||Math.abs(p.x)>halfWidth)){
        p.returning=true;p.secondary='Returning Blade';p.hit.clear();this.enemies.resetHits(p);p.raw*=returnScale
        p.vx=-p.vx;p.vy=((returningOwner?-returningOwner.tall*.5:player.y-38)-p.y)*Math.abs(p.vx)/Math.max(1,Math.abs(ownerX-p.x))
        continue
      }
      if (hit !== false || p.returning&&returningOwner&&(p.x-ownerX)*p.vx>=0 || p.lifetime <= 0 || Math.abs(p.x) > halfWidth || (p.y < top && !p.gravity) || p.y > 0) this.shots.splice(i, 1)
    }
    this.enemies.finishRepairs()
    this.previous = { x: player.x, y: player.y }
    if (!this.enemies.dummy || !this.vitals.dummyHealth || !this.vitals.health || cfg.mode === 'passive') return
    if(blocked){this.clock=this.warning=0;return}
    this.clock += ms-.25*Math.min(trembling,ms)
    const warning = Math.min(cfg.warning, cfg.interval)
    if (this.clock >= cfg.interval - warning) {
      if (!this.warning) this.powers.targetFacing=this.aim = player.x < this.dummyX ? -1 : 1
      this.warning = Math.max(1, cfg.interval - this.clock)
    }
    if (this.clock >= cfg.interval) {
      this.spawn(cfg.mode, { x: this.dummyX, y: -43 }, this.aim, 'dummy', ++this.sequence)
      this.clock %= cfg.interval
      this.warning = 0
    }
  }
}

