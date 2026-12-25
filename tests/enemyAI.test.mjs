import test from 'node:test'
import assert from 'node:assert/strict'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {tiers,intercept,tuning} from '../src/pixi/enemyAI.ts'

const player={x:0,y:0,height:88,guard:'none',rollMs:-1,facing:1}
const gob={species:'Goblin',kit:'sword',profile:'Warrior',rank:'Normal',level:1}
function setup(tier=5,c=gob,x=38){
 const m=new EnemyManager(),e=m.spawn({...c,tier},x,true)
 e.cooldown=2000
 m.rng=()=>0
 return {e,m}
}
const swing=(id=1,impact=600)=>({...player,swing:{id,heavy:true,impact,reach:70,recovery:false}})
const attack=()=>({owner:'player',id:1,raw:20,type:'physical',hit:new Set()})
function advance(m,ms,p=player,dt=10){for(let i=0;i<ms;i+=dt)m.step(Math.min(ms-i,dt),p,960)}

test('tier is orthogonal to rank and species, resets do not release locks or restore resources',()=>{
 for(const c of [gob,{...gob,species:'Orc',level:40,rank:'Boss'},{...gob,profile:'Archer',kit:'bow',rank:'Elite',level:20},{...gob,profile:'Pink',kit:'natural',species:'Slime',level:10}]){
  const {e}=setup(1,c)
  e.lock=800;e.hp=4;e.stamina=1;e.mp=0
  for(let i=1;i<=5;i++){
   e.changeTier(i)
   assert.deepEqual(e.stats,setup(i,c).e.stats)
   assert.deepEqual([e.lock,e.hp,e.stamina,e.mp,e.cooldown],[800,4,1,0,2000])
  }
 }
})
test('one opportunity, no per-frame rerolls, fixed minimum response at 30, 60, 120 Hz',()=>{
 for(const hz of [30,60,120])for(let i=1;i<=5;i++){
  const {m,e}=setup(i)
  let calls=0
  m.rng=()=>{calls++;return 0}
  const dt=1000/hz
  const cue=swing(1,100)
  let first
  for(let j=0;j<hz;j++){
   m.step(dt,cue,960)
   if(e.dodgeTime>=0||e.action==='guard')first??=m.time-dt
   assert(!(e.action==='guard'&&e.dodgeTime>=0))
  }
  if(i<=2)assert.equal(first,undefined)
  else{
   assert(first+1e-6>=tiers[i-1].delay&&first<=tiers[i-1].delay+dt+1)
   assert.equal(calls,3)
  }
 }
 const {m}=setup()
 let n=0;m.rng=()=>{n++;return .99}
 advance(m,1500,swing(),5)
 assert.equal(n,3)
})
test('invalidated threat, unsupported species, cooldown and missing stamina cannot cause defense',()=>{
 const {m,e}=setup()
 m.step(10,swing(),960);assert(e.brain.pending)
 advance(m,900,player)
 assert(!e.brain.pending&&e.dodgeTime<0&&e.action!=='guard')
 for(const c of [{...gob,kit:'bow',profile:'Archer'},{...gob,species:'Slime',kit:'natural',profile:'Black'}]){
  const {m,e}=setup(5,c)
  e.stamina=9;e.regenDelay=3000
  advance(m,750,swing())
  assert(!e.brain.pending&&!e.guarding&&e.dodgeTime<0)
 }
})
test('guard success requires actual authored active frame and conditional perfect attempt',()=>{
 for(const [time,perfect] of [[310,false],[510,true],[700,false]]){
  const {m,e}=setup()
  e.dodgeDelay=2000
  for(let t=0;t<time;t+=10)m.step(10,swing(3,500-t),960)
  const hp=e.hp
  m.damage(e,attack(),'melee_1h',0)
  assert.equal(e.hp===hp,perfect)
 }
})
test('sidestep spends once, dodge is limited to the invulnerability interval',()=>{
 const {m,e}=setup()
 advance(m,280,swing(2,100))
 assert.equal(e.stamina,80)
 const hp=e.hp
 m.damage(e,attack(),'melee_1h',0);assert.equal(e.hp,hp)
 advance(m,450)
 m.damage(e,attack(),'melee_1h',0);assert(e.hp<hp)
})
test('trajectory considers owner, direction, height, lifetime and gravity, invalidates before defense',()=>{
 const {m,e}=setup(5,gob,195)
 const q={kind:'bow',owner:'player',id:55,x:0,y:-45,vx:300,vy:0,gravity:0,lifetime:2}
 for(const kind of ['bow','crossbow','wand','staff','shuriken'])assert(Number.isFinite(intercept(e,{...q,kind})))
 for(const patch of [{owner:'dummy'},{vx:-300},{y:-200},{lifetime:.01},{gravity:1800}])assert.equal(intercept(e,{...q,...patch}),Infinity)
 m.step(10,player,960,true,[q]);assert(e.brain.pending)
 advance(m,700);assert(!e.brain.pending&&e.dodgeTime<0)
})
test('adaptive observations require repeats, expire, and clear on loss, reset and removal',()=>{
 const {m,e}=setup()
 m.rng=()=>.99
 for(let i=1;i<=3;i++){
  advance(m,120,swing(i))
  assert.equal(e.brain.memory.length,i)
  assert.equal(e.brain.adaptation>0,i===3)
 }
 advance(m,tuning.decay+150)
 assert.equal(e.brain.memory.length,0)
 advance(m,120,swing(5));e.brain.resetMemory();assert.equal(e.brain.memory.length,0)
 advance(m,120,swing(6));m.step(10,{...player,x:900},960)
 assert(!e.target&&!e.brain.memory.length&&!e.brain.pending)
 advance(m,120,swing(7));m.remove(e.id)
 assert(!e.brain.pending&&!e.brain.memory.length)
})
test('resource reserve, exhaustion, no free mana, no cancellation and death priority',()=>{
 for(const tier of [1,3,5]){
  const {m,e}=setup(tier)
  e.cooldown=0;e.stamina=8;e.regenDelay=1000
  advance(m,10)
  assert.equal(e.attacking,tier===1)
  if(tier===1){
   assert.equal(e.stamina,0)
   e.changeTier(5);advance(m,90,swing());assert(e.attacking)
  }
  advance(m,11000)
  assert(e.cycle>0)
  m.damage(e,{...attack(),raw:99999},'hammer',0)
  e.changeTier(2);advance(m,50);assert.equal(e.action,'death')
 }
 const {m,e}=setup(4,{...gob,species:'Dragon',profile:'Fire Dragon',kit:'natural'},350)
 e.cooldown=0;e.mp=0
 advance(m,150);assert.equal(e.cycle,0);assert(e.mp<10)
})


test('advanced threats use the shortest time to impact and do not mutate shots',()=>{
 const {m,e}=setup(4,gob,240)
 const shot={id:1,x:0,y:-30,vx:260,vy:0,gravity:0,lifetime:3,kind:'wand',owner:'player'}
 const near={...shot,x:60,id:2}
 m.step(10,player,960,true,[shot,near])
 assert.equal(e.brain.threat.id,'p2')
 assert.equal(e.brain.threats,2)
 assert.equal(e.brain.escape,-1)
 assert.equal(near.x,60)
 m.step(10,player,960,false,[shot,near])
 assert(!e.target&&!e.brain.pending)
})
test('tier changes preserve active attacks, guard break, dodge cooldown and pause stops decisions',()=>{
 const {m,e}=setup()
 e.dodgeDelay=1500;e.lock=900;e.play('hit_heavy','Guard Break')
 e.changeTier(4);m.paused=true
 advance(m,300,swing())
 assert.equal(e.lock,600)
 assert.equal(e.dodgeDelay,1200)
 assert.equal(e.brain.decisions,0)
 assert.equal(e.state,'Guard Break')
 m.paused=false
 advance(m,900)
 assert(e.brain.decisions>0)
})
test('idle attacker never raises shield against a nonexistent cue, staggered schedules stay bounded',()=>{
 const m=new EnemyManager()
 const group=tiers.map((_,i)=>m.spawn({...gob,tier:i+1},25+5*i))
 advance(m,10)
 assert.equal(new Set(group.map(e=>e.brain.next)).size,5)
 for(let i=0;i<500;i++){
  m.step(20,player,960)
  assert(group.every(e=>e.action!=='guard'&&e.dodgeTime<0))
 }
 for(const e of group){
  assert(e.cycle>0)
  assert(e.brain.decisions<=202)
  assert(e.brain.history.length<=tuning.historyLimit)
 }
})
