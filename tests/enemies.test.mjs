import test from 'node:test'
import assert from 'node:assert/strict'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {enemyStats,colors,ranks,base,overflow,resist} from '../src/pixi/enemyStats.ts'
import growth from '../src/assets/enemies/growth.json' with {type:'json'}
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
const p={x:0,y:0,height:88,guard:'none',rollMs:-1,facing:1}
const slime=(profile='Green')=>({species:'Slime',profile,level:1,rank:'Normal',kit:'natural'})
const gob={species:'Goblin',profile:'Warrior',level:1,rank:'Normal',kit:'sword'}
const strike=(raw=1)=>({owner:'player',raw,id:1,hit:new Set(),type:'physical'})
test('dashboard auto spawn respects pause, death, cap and toggle',()=>{
 const m=manager()
 m.autoSpawn=true
 m.paused=true
 m.step(10,p,960)
 m.paused=false
 m.step(10,p,960,false)
 assert.equal(m.list.length,0)
 m.step(10,p,960)
 assert.equal(m.list[0].config.species,'Goblin')
 m.rng=()=>.1
 advance(m,4990)
 assert.equal(m.list.length,1)
 advance(m,10)
 assert.equal(m.list[1].config.species,'Slime')
 advance(m,25000)
 assert.equal(m.list.length,3)
 m.autoSpawn=false
 m.remove(m.list[0].id)
 advance(m,6000)
 assert.equal(m.list.length,2)
 m.autoSpawn=true
 m.step(10,p,960)
 assert.equal(m.list.length,3)
 assert.ok(m.list.every(e=>!e.developer))
})
function manager(){
 const m=new EnemyManager()
 m.rng=()=>.5
 return m
}

test('crowd crosses allies, keeps independent attacks and releases slots at death',()=>{
 for(const hz of [30,60,120]){
  const m=manager(),group=Array.from({length:5},(_,i)=>m.spawn(gob,90+40*i))
  const hits=new Set()
  m.onStrike=a=>hits.add(a.source.id)
  let peak=0
  for(let i=0;i<hz*10;i++){
   m.step(1000/hz,p,960)
   peak=Math.max(peak,group.filter(e=>e.attacking).length)
   for(const e of group){
    assert(Math.abs(e.correction)<=Math.min(18,.3*Math.abs(e.vx))+1e-6)
    if(e.vx)assert(e.actualVx*e.vx>0)
    assert.notEqual(e.state,'Waiting')
   }
  }
  assert(group.some(e=>e.x<0)&&group.some(e=>e.x>0))
  assert.equal(hits.size,5)
  assert(peak>=2)
  assert.equal(new Set(group.map(e=>e.slot)).size,5)
  const e=group[0]
  m.damage(e,strike(9999),'hammer',0)
  assert.equal(e.slot,0)
  m.clear()
  assert(group.every(e=>!e.slot&&!e.target))
 }
})
test('four independent attackers can strike together with a fifth on cooldown',()=>{
 const m=manager(),events=[]
 for(const x of [44,-44,23,-23])m.spawn(gob,x)
 m.spawn({...gob,profile:'Archer',kit:'bow'},190).cooldown=3000
 m.onStrike=a=>events.push(a.source.id)
 advance(m,600)
 assert.equal(new Set(events).size,4)
 assert(m.list[4].cooldown>0)
})
test('dummy visibility never changes pursuit, crossing, return or reacquisition',()=>{
 for(const side of [-1,1]){
  const a=manager(),b=manager()
  b.dummy=false
  const x=a.spawn(gob,220*side),y=b.spawn(gob,220*side)
  for(let i=0;i<350;i++){
   a.step(10,p,960);b.step(10,p,960)
   assert.equal(x.x,y.x)
   assert.equal(x.action,y.action)
  }
  assert(Math.abs(x.x)<60)
  advance(a,1400,{...p,x:-900*side})
  assert(!x.target&&!x.slot)
  assert.equal(x.state,'Return')
  advance(a,50)
  assert(x.target&&!x.homeward)
  for(let i=0;i<600;i++)a.step(10,p,960,false)
  assert(!x.target&&!x.slot&&!x.homeward)
  assert(Math.abs(x.x-x.home)<65)
 }
})
test('edge positions stay inside arena and small displacements preserve animation',()=>{
 for(const side of [-1,1]){
  const m=manager()
  for(let i=0;i<5;i++)m.spawn(gob,side*(200-i*30))
  for(let i=0;i<600;i++){
   m.step(10,{...p,x:side*270},320)
   for(const e of m.list){
    assert(Math.abs(e.x)<=296)
    if(e.slot)assert(Math.abs(m.playerX+e.slot)<=296)
   }
  }
  assert(m.list.every(e=>e.cycle>0))
 }
 const m=manager(),e=m.spawn(gob,125)
 for(let i=0;i<10;i++)m.step(10,{...p,x:i%2?2:-2},960)
 assert.equal(e.action,'walk')
 assert(e.frame>0||e.elapsed>=99)
 advance(m,100,{...p,x:260})
 assert(e.vx>0&&e.facing===1)
})

function advance(m,n,player=p){for(let t=0;t<n;t+=10)m.step(10,player,960)}
test('40 growth paths retain every point at every level, all ranks',()=>{
 let count=0
 for(const [k,w] of Object.entries(growth)){
  assert.equal(w.reduce((a,b)=>a+b),100)
  for(const s of colors.includes(k)?['Slime']:k.endsWith(' Dragon')?['Dragon']:['Goblin','Orc']){
   count++
   let last=base[s].slice(0,5)
   for(let l=1;l<=40;l++){
    const a=Object.values(enemyStats(s,k,l,'Normal').attributes)
    assert.equal(a.reduce((a,b)=>a+b),base[s].slice(0,5).reduce((a,b)=>a+b)+base[s][5]*(l-1))
    for(const rank of ranks)assert.deepEqual(Object.values(enemyStats(s,k,l,rank).attributes),a)
    assert(a.every((n,i)=>n>=last[i]));last=a
   }
  }
 }
 assert.equal(count,40)
 assert.deepEqual(ranks.map(r=>enemyStats('Orc','Defender',1,r).maxStamina),[150,165,180,210,263,300])
 assert.equal(enemyStats('Dragon','Fire Dragon',40,'Normal').maxStamina,401)
})
test('ten variants, six elements, one weakness and armor channel',()=>{
 const m=manager()
 assert.deepEqual(colors.map(c=>m.spawn(slime(c),50).stats.type),['physical','water','fire','electric','earth','earth','ice','wind','physical','physical'])
 assert.equal(resist(100,-100),175);assert(Math.abs(resist(100,99)-15)<.001)
 const red=m.list[2]
 m.damage(red,{...strike(10),type:'water',channels:{physical:10}},'wand',0)
 assert.equal(red.hp,70-Math.round(13+1000/108))
})
test('exhaustion, stagger, immunity and natural regeneration delay',()=>{
 const m=manager(),e=m.spawn(slime(),50);m.ai=false
 assert(e.spend(50));assert(!e.spend(1));assert.equal(e.lock,0)
 m.damage(e,strike(),'dagger',0);assert.equal(e.lock,1200)
 advance(m,600);m.damage(e,strike(),'hammer',0);assert.equal(e.lock,600)
 advance(m,600);assert.equal(e.stamina,15);assert.equal(e.immunity,1500)
 m.damage(e,strike(),'hammer',0);assert.equal(e.stamina,15)
 e.spend(5);advance(m,1000);assert.equal(e.stamina,10)
 advance(m,500);assert.equal(e.immunity,0);assert(Math.abs(e.stamina-14)<.001)
})
test('perfect block and single guard cost with partial and exact depletion',()=>{
 assert.equal(overflow(4,8).ratio,.5)
 const m=manager(),e=m.spawn(gob,50);e.facing=-1;e.play('guard','Block')
 e.frame=e.clip.guardActivation-1
 m.damage(e,strike(20),'melee_1h',0);assert.equal(e.hp,80)
 e.elapsed=90;e.stamina=8
 m.damage(e,strike(20),'melee_1h',0)
 assert.equal(e.hp,75);assert.equal(e.state,'Guard Break');assert.equal(e.lock,1800)
})
test('Pink priorities and delayed cast, Black heals only actual damage',()=>{
 const m=manager(),pink=m.spawn(slime('Pink'),0),a=m.spawn(slime(),10)
 const human=m.spawn(gob,5);human.hp=1;a.hpDelay=5000;a.hp=20;pink.hp=21
 assert.equal(m.healTarget(pink),a);pink.hp=19;assert.equal(m.healTarget(pink),pink)
 pink.hp=70;advance(m,620);assert.equal(a.hp,27)
 const b=m.spawn(slime('Black'),20);b.hp=50;b.absorb(0);b.absorb(18);assert.equal(b.hp,51.8)
})
test('shared sweep hits two entities once each and death is single, non-looping',()=>{
 const m=manager(),e=m.spawn(slime(),35),f=m.spawn(slime(),44)
 let deaths=0;m.onDeath=()=>deaths++
 const b={hand:{x:0,y:-16},tip:{x:60,y:-16},radius:4},a=strike(15)
 for(let i=0;i<5;i++)m.swing(a,b,b,'melee_1h')
 assert.equal(e.hp,56);assert.equal(f.hp,56)
 m.swing(strike(100),b,b,'melee_1h');m.swing(strike(100),b,b,'melee_1h')
 assert.equal(deaths,2);advance(m,950);assert.equal(m.list.length,2)
 advance(m,10);assert.equal(m.list.length,0)
})
test('both facings and exactly one smash per authored event',()=>{
 for(const x of [-55,55]){
  const m=manager(),e=m.spawn({...gob,species:'Orc',profile:'Berserker',kit:'smash'},x)
  const events=[];m.onStrike=a=>events.push(a)
  advance(m,1700);assert.equal(e.facing,-Math.sign(x));assert.equal(events.length,1)
  assert.equal(events[0].action,'ground_smash')
 }
})
test('encounter routes enemy arrows through player guard and roll, not other enemies',()=>{
 for(const rollMs of [-1,120]){
  const a=new Encounter(trainingDefaults,()=>{},()=>.5)
  const e=a.enemies.spawn({...gob,profile:'Archer',kit:'bow'},190)
  let shot=false
  for(let i=0;i<140;i++){a.step(10,{...p,rollMs},960,-600);if(a.shots[0]?.source===e)shot=true}
  assert(shot);assert.equal(e.hp,e.stats.maxHealth)
  assert.equal(a.vitals.health===100,rollMs===120)
 }
})
test('player projectile selects nearest living body, not the corpse or dummy behind it',()=>{
 const a=new Encounter(trainingDefaults,()=>{},()=>.5)
 const corpse=a.enemies.spawn(slime(),30),e=a.enemies.spawn(slime(),70)
 a.enemies.damage(corpse,strike(999),'hammer',0);a.enemies.ai=false
 a.begin();a.release('wand',{x:0,y:-16},1)
 for(let i=0;i<50;i++)a.step(10,p,960,-600)
 assert(e.hp<70);assert.equal(a.vitals.dummyHealth,100)
})
test('Dragon restricted, repeated cleanup drops selection and projectiles',()=>{
 const a=new Encounter(trainingDefaults,()=>{},()=>.5),m=a.enemies
 const dragon={...slime('Fire Dragon'),species:'Dragon'}
 assert.throws(()=>m.spawn(dragon,210))
 assert.equal(m.spawn(dragon,210,true).boxes.length,3);m.clear()
 for(let i=0;i<30;i++){
  const e=m.spawn({...gob,profile:'Archer',kit:'bow'},200,true);m.selected=e.id
  for(let n=0;n<70;n++)a.step(10,p,960,-600)
  assert(a.shots.length);m.clear();assert.equal(m.selected,0);assert.equal(a.shots.length,0)
 }
})

test('cleared and reset enemies ignore late atlas completion',async()=>{
 const m=manager(),pending=new Map()
 m.prepare=e=>new Promise(resolve=>pending.set(e.id,resolve))
 const first=Array.from({length:20},(_,i)=>m.spawn(gob,50+i,true))
 m.reset(first[0].id)
 const replacement=m.list.at(-1)
 m.clear()
 const current=m.spawn(gob,50,true)
 for(const old of [...first,replacement])pending.get(old.id)()
 await Promise.resolve()
 assert.deepEqual(m.list,[current])
 assert.equal(current.ready,false)
 assert(first.every(e=>e.removed&&!e.ready))
 assert(replacement.removed&&!replacement.ready)
 pending.get(current.id)()
 await Promise.resolve()
 assert(current.ready)
})
