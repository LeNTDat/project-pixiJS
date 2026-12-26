import test from 'node:test'
import assert from 'node:assert/strict'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {humanoidSkills,liveSkills,skillFrame} from '../src/pixi/enemyHumanoidSkills.ts'

const fighter={x:0,y:0,height:89,guard:'none',rollMs:-1,facing:1}
const spawn=(m,profile='Berserker',kit='heavy',x=-35,species='Goblin')=>
 m.spawn({species,profile,level:20,rank:'Elite',kit,tier:3},x,true)
test('approved roster and exported runtime clips',()=>{
 assert.equal(humanoidSkills.length,36)
 assert.equal(new Set(humanoidSkills.map(d=>d.id)).size,36)
 assert.equal(liveSkills.length,36)
 for(const d of liveSkills)for(const clip of Object.values(d.clips)){
  assert.equal(clip.ms.reduce((a,b)=>a+b),d.duration)
  assert.equal(clip.poses.length,clip.ms.length)
  assert.equal(skillFrame(clip,d.duration),clip.ms.length-1)
 }
})
test('Whirlwind spends once and emits three windows including a skipped frame',()=>{
 for(const sign of [-1,1]){
  const m=new EnemyManager()
  m.ai=false
  const e=spawn(m,'Berserker','heavy',sign*35)
  const hits=[]
  m.onStrike=s=>hits.push(s)
  const st=e.stamina
  assert(m.requestSkill(e,'berserker.whirlwind',fighter))
  assert.equal(e.stamina,st-24)
  assert.equal(e.facing,-sign)
  assert(!m.requestSkill(e,'berserker.whirlwind',fighter))
  m.step(349,fighter,400)
  assert.equal(hits.length,0)
  m.step(401,fighter,400)
  assert.equal(hits.length,3)
  assert(hits.every(h=>h.raw===e.damage*.45&&h.cost===8.8))
  m.step(250,fighter,400)
  assert.equal(e.skill,undefined)
  assert.equal(e.skills.cooldownRemaining('berserker.whirlwind',m.time),8000)
 }
})
test('cancelled casting, independent cooldown and shared projectile hit set',()=>{
 const m=new EnemyManager()
 m.ai=false
 const a=spawn(m,'Archer','bow',-75),b=spawn(m,'Archer','bow',75)
 const strikes=[]
 m.onStrike=e=>strikes.push(e)
 assert(m.requestSkill(a,'archer.multi_shot',fighter))
 assert(m.requestSkill(b,'archer.multi_shot',fighter))
 a.lock=2000
 m.step(400,fighter,400)
 assert.equal(a.skill,undefined)
 assert.equal(strikes.length,3)
 assert(strikes.every(s=>s.source===b&&s.skill.hit===strikes[0].skill.hit))
 assert.equal(a.skills.cooldownRemaining('archer.multi_shot',m.time),7600)
})
test('protective radius and escape displacement use authored times',()=>{
 const m=new EnemyManager()
 m.ai=false
 const defender=spawn(m,'Defender','sword',-35),ally=spawn(m),far=spawn(m,'Warrior','sword',-140)
 const mp=defender.mp
 assert(m.requestSkill(defender,'defender.protective_stance',fighter))
 assert.equal(defender.mp,mp-8)
 m.step(350,fighter,400)
 assert.equal(ally.protectedUntil,2350)
 assert.equal(far.protectedUntil,0)
 const archer=spawn(m,'Archer','bow',30)
 assert(m.requestSkill(archer,'archer.quick_escape',fighter))
 m.step(900,fighter,400)
 assert.equal(archer.x,126)
 assert.equal(archer.skill,undefined)
})

test('Charge stops at the first contact and emits one strike',()=>{
 const m=new EnemyManager()
 m.ai=false
 const e=spawn(m,'Knight','sword',-100,'Orc'),hits=[]
 m.onStrike=h=>hits.push(h)
 assert(m.requestSkill(e,'knight.charge',fighter))
 m.step(299,fighter,400)
 assert.equal(e.x,-100)
 m.step(601,fighter,400)
 assert.equal(e.x,-24)
 assert.equal(hits.length,1)
 assert.equal(e.skill,undefined)
})

const kitByWeapon={melee_1h:'sword',melee_2h:'greatsword',hammer:'hammer',mace:'mace',axe:'axe',
 great_axe:'heavy',great_hammer:'smash',spear:'spear',polearm:'polearm',dagger:'dagger',shuriken:'shuriken',
 dual_dagger:'dual',cestus:'cestus',bow:'bow',crossbow:'crossbow',wand:'wand',staff_1h:'staff1',staff:'staff'}
for(const d of humanoidSkills)test(d.id+' validates loadout and completes its authored lifecycle',()=>{
 for(const species of ['Goblin','Orc']){
  const m=new EnemyManager();m.ai=false
  const kit=['mage.arcane_barrier','shaman.curse'].includes(d.id)?'spellbook':kitByWeapon[d.weapon]
  const gap=d.profile==='P'?85:Math.min(d.geometry.rangePx||30,30)
  const e=m.spawn({species,profile:d.classId,kit,level:1,rank:'Elite',element:'ice'},-gap,true)
  const p={...fighter,facing:1}
  if(d.id==='marksman.rapid_reload')e.reloadUntil=850
  if(d.id==='shaman.healing'){e.hp*=.5;e.hpDelay=5000}
  const startHP=e.hp, strikes=[]
  m.onStrike=event=>strikes.push(event)
  const cursed=[]
  m.onCurse=()=>cursed.push(true)
  if(d.id==='defender.taunt'){
   assert(!m.requestSkill(e,d.id,p))
   continue
  }
  assert(m.requestSkill(e,d.id,p),species+' '+kit)
  assert(!m.requestSkill(e,d.id,p))
  m.step(d.release,p,400)
  if(d.id==='shaman.healing')assert(e.hp>startHP)
  if(d.id==='shaman.curse')assert.equal(cursed.length,1)
  if(d.id==='mage.arcane_barrier')assert.equal(e.barrier,e.stats.maxHealth*.12)
  if(d.id==='marksman.rapid_reload')assert.equal(e.reloadUntil,400)
  m.step(d.duration-d.release,p,400)
  assert.equal(e.skill,undefined)
  assert(e.skills.cooldownRemaining(d.id,m.time)>0)
  if(d.multiplier)assert(strikes.length>0, d.id)
  if(d.id.startsWith('mage.elemental_'))assert(strikes.every(h=>h.element==='ice'))
 }
})
test('Shield Wall keeps its guard through recovery and releases at expiry',()=>{
 const m=new EnemyManager();m.ai=false
 const e=spawn(m,'Defender','mace',-30,'Orc')
 assert(m.requestSkill(e,'defender.shield_wall',fighter))
 m.step(349,fighter,400)
 assert(!e.guardingSkill)
 m.step(251,fighter,400)
 assert.equal(e.skill,undefined)
 assert(e.guardingSkill)
 assert(e.busy)
 assert(!m.requestSkill(e,'defender.taunt',fighter))
 m.step(1750,fighter,400)
 assert(!e.guardingSkill)
 assert(!e.busy)
})
for(const species of ['Goblin','Orc'])for(const [profile,kit,baseCost] of [['Mage','wand',5],['Shaman','staff1',7],['Mage','staff',10]]){
 test(species+' '+kit+' normal AI spends Mana and launches without a melee overlap',()=>{
  for(const direction of [-1,1]){
   const m=new EnemyManager();m.rng=()=>.2
   const e=m.spawn({species,profile,kit,level:30,rank:'Normal',tier:3},-115*direction)
   const strikes=[];m.onStrike=s=>strikes.push(s)
   const max=e.mp
   for(let i=0;i<220&&!strikes.length;i++)m.step(16,fighter,500)
   assert(strikes.length>0)
   assert(strikes.every(s=>s.ranged&&s.element&&(s.x-e.x)*direction>0))
   assert(e.mp<max)
   assert.equal(e.magicCost,baseCost)
   assert.equal(e.magicLog.basicCasts,1)
  }
 })
}
test('automatic lower-rank spawner can assign a compatible caster',()=>{
 const m=new EnemyManager()
 m.autoSpawn=true;m.rng=()=>.9
 m.step(16,fighter,500)
 const e=m.list[0]
 assert.equal(e.config.profile,'Shaman')
 assert.equal(e.config.species,'Orc')
 assert.equal(e.config.rank,'Normal')
 assert.ok(['wand','staff_1h','staff'].includes(e.weapon))
 assert.ok(e.equipment?.inv.items.length)
 assert.equal(e.elemental,'ice')
})

test('fixed loadout skills require Mana even when no equipment PowerState exists',()=>{
 const m=new EnemyManager()
 const mage=m.spawn({species:'Goblin',profile:'Mage',kit:'wand',level:20,rank:'Elite',element:'ice'},-75,true)
 const defender=m.spawn({species:'Orc',profile:'Defender',kit:'mace',level:20,rank:'Elite'},-42,true)
 assert.equal(mage.power,undefined)
 mage.mp=0
 defender.stamina=0
 assert.equal(m.requestSkill(mage,'mage.elemental_bolt',fighter),false)
 assert.equal(mage.skillDecision.reason,'Insufficient Mana')
 assert.equal(m.requestSkill(defender,'defender.shield_wall',fighter),false)
 assert.equal(m.skillEligibility(defender,'defender.shield_wall',fighter).reason,'Insufficient Stamina')
 mage.mp=8
 assert.equal(m.requestSkill(mage,'mage.elemental_bolt',fighter),true)
 assert.equal(mage.mp,0)
})
