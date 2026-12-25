import type {VisibleSwing} from './enemyAI.ts'
import {EnemyManager,type Enemy,type Strike} from './enemies.ts'
import {PowerState} from './powers.ts'
import {launch,fly} from './trajectory.ts'
import {ballistics} from './balance.ts'
import {Stamina} from './stamina.ts'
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
export type Fighter = Point & { swing?:VisibleSwing,incapacitated?:boolean, aim?: Point, arc?: number, facing: number, rollMs: number, guard: GuardItem, defense?: { item: GuardItem, window: GuardWindow, now: number, holdAt: number }, height: number }
export type Projectile = Attack & Point & { source?:Enemy, material?:string, kind: Shot, vx: number, vy: number, gravity?:number, lifetime: number }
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
    const attack:Attack={owner:'dummy',id:++this.sequence,hit:new Set(),raw,type:source.stats.type,
      criticalChance:source.stats.criticalChance,criticalDamage:source.stats.criticalDamage,
      power:source.stats.attributes.STR*.5+5,accuracy:ranged?source.stats.rangedAccuracy:undefined}
    if(!ranged){this.contact(attack,'player',player,0,{x,y},source);return}
    const kind=action==='attack_bow'?'bow':'wand'
    const gravity=kind==='bow'?ballistics.bow.gravity:0
    // Crossing behind a committed shot cannot reverse the projectile.
    const dx=source.facing*Math.abs(player.x-x)
    const velocity=launch(dx,player.y-player.height*.5-y,shots[kind].speed,gravity,source.facing)
    this.shots.push({...attack,source,kind,x,y,...velocity,gravity,lifetime:5})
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
  private sequence = 0
  private fired = false
  private attack = 0
  private clock = 0
  private rng: () => number
  private notify: (result: Feedback) => void
  private previous?: Point
  private bonus:NonNullable<Parameters<typeof derive>[2]>={criticalChance:0,criticalDamage:0}
  private impulses: {target:Owner,distance:number,age:number}[]=[]
  private displacement=0
  setBonuses(bonus:typeof this.bonus) {
    this.bonus=bonus
    this.stamina.capacity(bonus.mods?.stamina??0)
    this.powers.sync(bonus.mods)
    this.stats=withProfile(derive(this.config.player,undefined,bonus),this.config.profiles.player,bonus.resistances,bonus.mods)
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
    this.stats = withProfile(derive(config.player,undefined,this.bonus),config.profiles.player,this.bonus.resistances,this.bonus.mods)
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

  onReject:(kind:'Mana'|'Stamina')=>void=()=>{}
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
    this.strike = undefined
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

  openWindow(motion: keyof typeof melee, damageScale=1, pushScale=1, weapon?:Weapon) {
    if (!this.attack || this.strike || !this.vitals.health) return
    const m=this.bonus.mods??{},a=effectiveAttributes(this.config.player,m)
    const attack=offense(this.stats,a,weapon??motion)
    this.hand=weapon??this.bonus.weapon??(motion.startsWith('heavy')?'melee_2h':'melee_1h')
    this.strike = { ...attack, buildup:m.buildup,power:(attack.power+(m.knockback??0))*pushScale, id: this.attack, hit: new Set(), owner: 'player', type: 'physical',channels:this.stats.extra,
      raw: (weapon ? profiles[weapon].base*(m.baseScale??1)+weighted(weapon,a)+(m.physical??0)+(m.melee??0) : melee[motion] + this.stats.meleeDamageBonus)*damageScale }
    this.powers.attack(this.strike)
  }

  closeWindow() {
    this.otherBlade=this.blade = null
    this.strike = undefined
  }

  private otherBlade:Blade|null=null
  swing(next: Blade,lane=0) {
    if (!this.strike || !this.vitals.health) return
    this.enemies.swing(this.strike,(lane?this.otherBlade:this.blade)??next,next,this.hand)
    if (this.enemies.dummy && sweptBlade((lane?this.otherBlade:this.blade) ?? next, next, targetBox(this.dummyX))) this.contact(this.strike, 'dummy',undefined,0,next.hand)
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
    const item = defense ? (timed || time >= defense.holdAt ? defense.item : 'none') : player?.guard
    const fx=this.effects[target]
    const gear=this.powers
    if(attack.hit.has(target)||attack.owner===target)return
    if(!player&&!attack.secondary)gear.impact(attack)
    let defenseStats=fx.active('wet')?{...stats,res:{...stats.res,electric:stats.res.electric-20}}:stats
    if(player)defenseStats=gear.defend(defenseStats)
    else defenseStats={...defenseStats,physicalDefense:defenseStats.physicalDefense*(1-(attack.penetration??0))*
      (gear.live('break')?1-gear.counts.break*gear.val(3,.05,.0625):1)}
    const attempt=(source?.effects??this.effects[attack.owner]).active('blind')?{...attack,accuracy:(attack.accuracy??100)-40}:attack
    const hit = resolve(attempt, target, defenseStats, !!player && dodging(player.rollMs, stats),
      item ?? 'none', !!front, this.rng, timed,this.stamina.value,this.stamina.settings.stGuard*gear.guardCost,player?this.bonus.mods?.guardScale:1)
    if (!hit) return
    if(source)source.brain.outcome=hit.damage?'Hit':hit.result
    if(hit.spent)this.stamina.spend(hit.spent)
    if(!attack.secondary)gear.start('combat',5000)
    if(player){
      if(hit.result==='DODGE')gear.dodge()
      if(hit.result==='BLOCK'||hit.result==='GUARD')gear.block(hit.result==='BLOCK',hit.result==='BLOCK'?attack.raw:(hit.spent??0)/Math.max(.001,this.stamina.settings.stGuard*gear.guardCost),'vx' in attack)
      if(hit.damage)hit.damage=gear.damage(hit.damage,hit.channels,!('vx' in attack),Math.max(0,attack.raw-hit.damage))
      if(hit.push)hit.push*=gear.rigid?0:(1-gear.val(55,.5,.625))*(gear.m.S3>=4?.7:1)
    }
    if(hit.damage&&hit.channels){
      const previous=fx.meters.filter(m=>m.left).map(m=>m.key)
      const variant=source?.config.profile
      if(variant==='Purple'||variant==='Orange')fx.build(variant==='Purple'?'poison':'bind')
      else {
        fx.hit(hit.channels,attack.buildup)
        if(variant==='Cyan')fx.build('slow')
      }
      source?.absorb(Math.min(hit.damage,this.vitals[key]))
      for(const m of fx.meters)if(m.left&&!previous.includes(m.key))
        this.notify({target,id:attack.id,message:m.key.toUpperCase()})
    }
    if(player&&hit.damage)this.hpDelay=5000
    if(!player&&hit.damage&&!attack.secondary)gear.hit(attack,Math.min(hit.damage,this.vitals[key]),!!hit.critical,hit.channels??{})
    this.vitals[key] = Math.max(0, this.vitals[key] - hit.damage)
    if(player&&hit.damage)gear.survive()
    if(!player&&!this.vitals[key]&&!attack.secondary)gear.kill()
    if(attack===this.strike&&hit.damage&&!this.connected){
      this.connected=true
      this.onWear('weapon')
    }
    if(player&&hit.result==='GUARD'&&hit.spent)this.onWear('shield')
    if(player&&hit.damage)this.onWear('armor')
    if(hit.push && this.vitals[key]){
      const x=player?.x??this.dummyX
      const sign=Math.sign(origin ? x-origin.x : 'vx' in attack ? Number(attack.vx) : 0)
      if(sign)this.impulses.push({target,distance:sign*hit.push,age:0})
    }
    const message = (hit.critical?'CRIT ':'')+hit.result + (hit.damage ? ' −' + hit.damage : '') + (!this.vitals[key] ? ' · KO' : '')
    this.notify({ target, id: attack.id, message })
    if (!this.vitals[key]) {
      fx.clear()
      this.warning = 0
      if (player) this.stop()
    }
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
      const raw=fx.tick(ms),damage=side==='player'&&raw?this.powers.damage(raw):raw
      if(damage){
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
      this.enemies.onStrike=event=>this.enemyAttack(event,player)
      this.enemies.step(ms,player,halfWidth,this.vitals.health>0,this.shots)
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
      else if(hit!==false)this.contact(p,incoming?'player':'dummy',incoming?player:undefined,ms-hit*Math.min(ms,p.lifetime*1000),undefined,p.source)
      p.lifetime -= dt
      if(!incoming&&p.kind==='shuriken'&&this.powers.has(32)&&!p.returning&&(hit!==false||Math.abs(p.x-player.x)>145||Math.abs(p.x)>halfWidth)){
        p.returning=true;p.secondary='Returning Blade';p.hit.clear();this.enemies.resetHits(p);p.raw*=this.powers.val(32,.6,.75)
        p.vx=-p.vx;p.vy=(player.y-38-p.y)*Math.abs(p.vx)/Math.max(1,Math.abs(player.x-p.x))
        continue
      }
      if (hit !== false || p.lifetime <= 0 || Math.abs(p.x) > halfWidth || (p.y < top && !p.gravity) || p.y > 0) this.shots.splice(i, 1)
    }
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

