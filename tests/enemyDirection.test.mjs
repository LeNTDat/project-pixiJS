import test from 'node:test'
import assert from 'node:assert/strict'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {ranks} from '../src/pixi/enemyStats.ts'

const gob={species:'Goblin',profile:'Warrior',kit:'sword',level:1,rank:'Normal'}
const orc={...gob,species:'Orc'}
const archer={...gob,profile:'Archer',kit:'bow'}
const slime={...gob,species:'Slime',profile:'Green',kit:'natural'}
const dragon={...slime,species:'Dragon',profile:'Fire Dragon'}
const fighter=x=>({x,y:0,guard:'none',rollMs:-1,facing:1,height:88})
function arena(spec,x){
 const a=new Encounter(trainingDefaults,()=>{},()=>.5)
 const e=a.enemies.spawn(spec,x,true)
 const step=(x,y=0,rollMs=-1)=>a.step(10,{...fighter(x),y,rollMs},960,-540)
 return {a,e,step}
}
for(const [spec,gap] of [[gob,35],[archer,190],[orc,45],[{...orc,kit:'heavy',profile:'Berserker'},55],
 [{...orc,kit:'smash',profile:'Berserker'},55],[slime,35],[slime,155],[dragon,258],[dragon,350]]){
 test('mirrored damage, geometry and knockback: '+spec.species+' '+spec.kit+' '+gap,()=>{
  const results=[]
  for(const side of [-1,1]){
   const {a,e,step}=arena(spec,0)
   e.cooldown=100
   step(-gap*side)
   const points=[]
   for(let i=0;i<300&&a.vitals.health===100;i++){
    step(gap*side)
    if(e.attacking){
     assert.equal(e.facing,side)
     const grip=e.pose.weaponGrip
     const b=e.hitbox
     points.push([e.frame,grip&&e.local(grip).x*side,b&&Math.round((b.x+b.w/2)*side)+0])
    }
    for(const q of a.shots)assert(q.vx*side>0)
   }
   assert(a.vitals.health<100)
   assert(a.advancePush(30,gap*side,960,true)*side>0)
   results.push([a.vitals.health,points])
  }
  assert.deepEqual(results[0],results[1])
 })
}
test('walk, run, roll, jump, repeated crossings and immediate stops on both sides',()=>{
 for(const tier of [1,2,3,4,5])for(const side of [-1,1])for(const mode of ['walk','run','roll','jump','repeat']){
  const {a,e,step}=arena({...gob,tier},0)
  const n=mode==='walk'?120:mode==='run'?40:50
  e.cooldown=n*10+20
  for(let i=0;i<=n;i++){
   const t=i/n
   const x=mode==='repeat'?-30*Math.cos(5*Math.PI*t):60*t-30
   step(side*x,mode==='jump'?-95*Math.sin(Math.PI*t):0,mode==='roll'?i*10:-1)
  }
  for(let i=0;i<120&&a.vitals.health===100;i++)step(side*30)
  assert.equal(e.facing,side,mode)
  assert(e.x*side<30&&a.vitals.health<100,mode+' '+tier)
 }
})
test('committed attack cannot turn or shoot backwards, next attack turns after recovery',()=>{
 for(const side of [-1,1])for(const spec of [gob,archer])for(const recovery of [false,true]){
  const {a,e,step}=arena(spec,0)
  const x=side*(spec===gob?35:165)
  step(x)
  if(recovery){
   for(let i=0;i<150&&!e.hit;i++)step(x)
   assert(e.hit)
  }
  const hp=a.vitals.health
  for(let i=0;i<180&&e.attacking;i++){
   step(-x)
   assert.equal(e.facing,side)
   for(const q of a.shots)assert(q.vx*side>0)
  }
  // Crossing through an already released arrow can hit the swept player box.
  if(recovery&&spec===archer)assert(a.vitals.health<hp)
  else assert.equal(a.vitals.health,hp)
  const after=a.vitals.health
  for(let i=0;i<230&&a.vitals.health===after;i++)step(-x)
  assert.equal(e.facing,-side)
  assert(a.vitals.health<after)
 }
})
test('dead zone, both arena edges, opposing groups and independent hits',()=>{
 for(const side of [-1,1]){
  const {e,step}=arena(gob,0)
  e.cooldown=500
  for(let i=0;i<30;i++){step(i%2?3:-3);assert.equal(e.facing,1)}
  const a=new Encounter(trainingDefaults,()=>{},()=>.5)
  const x=side*910
  for(const dir of [-1,1])a.enemies.spawn(gob,x+dir*23)
  for(let i=0;i<60;i++)a.step(10,fighter(x),960,-540)
  assert(a.enemies.list.every(n=>n.cycle===1&&Math.abs(n.x)<=936))
  assert(a.vitals.health<80)
 }
})
test('shield faces new target and dodge travels away on either side',()=>{
 for(const side of [-1,1])for(const dodge of [false,true]){
  const m=new EnemyManager(),e=m.spawn({...gob,tier:5},0)
  e.cooldown=2000;m.rng=()=>0
  if(!dodge)e.dodgeDelay=1000
  m.step(10,fighter(-side*35),960)
  const p={...fighter(side*35),facing:-side}
  for(let i=0;i<55;i++)m.step(10,{...p,swing:{id:2,heavy:true,impact:500-i*10,reach:60,recovery:false}},960)
  assert.equal(e.facing,side)
  if(dodge)assert(e.dodgeTime>=0&&e.x*side<0)
  else{
   assert(e.guarding)
   const hit=origin=>m.damage(e,{id:2,owner:'player',raw:20,type:'physical',hit:new Set()},'melee_1h',origin)
   hit(p.x);const loss=e.stats.maxHealth-e.hp
   hit(-p.x);assert(e.stats.maxHealth-e.hp>loss*2)
  }
 }
})

test('all ranks and tiers acquire at 310, pursue to 650 from home and return without searching',()=>{
 for(const rank of ranks)for(let tier=1;tier<=5;tier++){
  const m=new EnemyManager(),e=m.spawn({...gob,tier,rank},0)
  const tick=x=>m.step(10,fighter(x),2000)
  tick(311);assert(!e.target)
  tick(310);assert(e.target&&e.vx>0)
  for(const x of [311,309,312,311,310]){tick(x);assert(e.target)}
  for(let i=0;i<100;i++)tick(650)
  assert(e.target)
  tick(651);assert(!e.target&&e.state==='Return'&&e.vx<0)
  assert.equal(e.brain.lastX,650)
  tick(e.x+310);assert(e.target)
 }
})
test('pursuit releases at boundary, hysteresis and commitment survive loss of sight',()=>{
 for(const side of [-1,1]){
  const m=new EnemyManager(),e=m.spawn(gob,side*800)
  const tick=x=>m.step(10,fighter(x*side),960)
  tick(910)
  for(let i=0;i<120;i++)tick(910)
  assert(e.attacking)
  tick(149);assert(!e.target&&e.attacking)
  for(let i=0;i<100;i++)tick(149)
  assert(!e.target&&e.x*side<=936)
  const f=m.spawn(gob,0)
  tick(310)
  for(let i=0;i<300;i++)tick(650)
  assert(f.target&&f.x*side>340)
  tick(651);tick(643);assert(!f.target)
  tick(642);assert(f.target)
 }
})
test('damage and long range player projectiles alone do not acquire a distant player',()=>{
 const {a,e,step}=arena(gob,450)
 a.enemies.dummy=false
 a.begin();a.release('wand',{x:0,y:-30},1)
 for(let i=0;i<220;i++){step(0);assert(!e.target)}
 assert(e.hp<e.stats.maxHealth)
})


test('Dragon detection and leash use their own minima, far stationary players are ignored',()=>{
 const m=new EnemyManager(),d=m.spawn(dragon,0,true),g=m.spawn(gob,0)
 const tick=x=>m.step(10,fighter(x),2000)
 for(let i=0;i<900;i++)tick(521)
 assert(!d.target&&!g.target)
 tick(520);assert(d.target&&!g.target)
 tick(900);assert(d.target)
 tick(901);assert(!d.target)
})
test('pursuit crosses the visible training dummy without losing the player',()=>{
 for(const side of [-1,1]){
  const {a,e,step}=arena(gob,110+side*150)
  for(let i=0;i<400;i++){
   step(110-side*100)
   assert(e.target)
  }
  assert((e.x-a.dummyX)*side<0&&a.vitals.health<100)
  assert.equal(a.vitals.dummyHealth,100)
 }
})
