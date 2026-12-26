import test from 'node:test'
import assert from 'node:assert/strict'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {slimeSkills,dragonSkills} from '../src/pixi/enemyNaturalSkills.ts'
const player={x:0,y:0,height:89,guard:'none',rollMs:-1,facing:1}
const slime=(m,profile,x=-35)=>m.spawn({species:'Slime',profile,level:30,rank:'Elite',kit:'natural',tier:3},x,true)
const dragon=m=>m.spawn({species:'Dragon',profile:'Fire Dragon',level:30,rank:'Elite',kit:'natural',tier:3},0,true)
for(const [profile,d] of Object.entries(slimeSkills)){
 test(profile+' uses authored species action with compatible resources',()=>{
  const m=new EnemyManager();m.ai=false
  const e=slime(m,profile,d.action==='attack_spit'?-100:-32)
  if(profile==='Black'){e.hp=e.stats.maxHealth*.3;const hp=e.hp;e.absorb(20);assert.equal(e.hp-hp,2);return}
  if(profile==='Pink')e.hp=e.stats.maxHealth*.2
  const hp=e.hp,mp=e.mp,hits=[]
  m.onStrike=x=>hits.push(x)
  assert(m.requestNatural(e,d,player))
  assert.equal(e.mp,mp-d.mana)
  assert(!m.requestNatural(e,d,player))
  for(let i=0;i<160;i++)m.step(16,player,500)
  if(profile==='Pink')assert(e.hp>=hp+e.stats.maxHealth*.1)
  else assert(hits.some(hit=>hit.element===d.element),profile)
 })
}
test('Fire Breath emits three authored ticks from the mouth regardless of update size',()=>{
 for(const step of [16,61,275]){
  const m=new EnemyManager();m.ai=false
  const e=dragon(m),p={...player,x:350},hits=[]
  m.onStrike=s=>hits.push(s)
  assert(m.requestNatural(e,dragonSkills.find(d=>d.action==='attack_fire_breath'),p))
  for(let t=0;t<2700;t+=step)m.step(step,p,550)
  assert.equal(hits.length,3)
  assert(hits.every(h=>h.cost===3&&h.x>200&&h.element==='fire'))
 }
})
test('Interrupted Fire Breath emits no future ticks',()=>{
 const m=new EnemyManager();m.ai=false
 const e=dragon(m),p={...player,x:350},hits=[]
 m.onStrike=s=>hits.push(s)
 assert(m.requestNatural(e,dragonSkills.find(d=>d.action==='attack_fire_breath'),p))
 m.step(900,p,550)
 e.play('idle','Interrupted')
 m.step(1600,p,550)
 assert.equal(hits.length,0)
})
test('Black Slime with EM04 absorbs 15% of eligible direct damage',()=>{
 const m=new EnemyManager(),e=slime(m,'Black')
 e.config.modifiers=['EM04'];e.hp=20
 e.absorb(80)
 assert.equal(e.hp,32)
})
test('Black lifesteal respects guard, dodge, perfect block and remaining Player HP',async()=>{
 const {Encounter,trainingDefaults}=await import('../src/pixi/encounter.ts')
 for(const mode of ['unguarded','guard','perfect','dodge','overkill']){
  const a=new Encounter(trainingDefaults,()=>{},()=>.99)
  const e=slime(a.enemies,'Black',25)
  e.hp=5
  if(mode==='overkill')a.vitals.health=2
  const p={...player,guard:mode==='guard'||mode==='perfect'?'shield':'none',rollMs:mode==='dodge'?85:-1}
  if(mode==='perfect')p.defense={item:'shield',window:{active:()=>true},now:100,holdAt:0}
  const hp=a.vitals.health
  a.enemyAttack({source:e,action:'attack_body_slam',x:25,y:-34,raw:40,cost:5,ranged:false},p)
  const dealt=hp-a.vitals.health
  if(mode==='perfect'||mode==='dodge')assert.equal(dealt,0)
  else assert(dealt>0)
  assert(Math.abs(e.hp-(5+dealt*.1))<1e-8)
 }
})
test('Fire Breath locks facing when the Player crosses and stops on Dragon death',()=>{
 const m=new EnemyManager();m.ai=false
 const e=dragon(m),p={...player,x:350},hits=[]
 m.onStrike=s=>hits.push(s)
 assert(m.requestNatural(e,dragonSkills.find(d=>d.action==='attack_fire_breath'),p))
 m.step(1100,p,550)
 m.step(400,{...p,x:-350},550)
 assert.equal(e.facing,1)
 assert.equal(hits.length,0)
 e.hp=1
 m.damage(e,{owner:'player',id:1,hit:new Set(),type:'physical',raw:1000},'melee_1h',0)
 assert.equal(e.action,'death')
 m.step(1000,p,550)
 assert.equal(hits.length,0)
})
test('Poison Pool cannot deal future ticks after its Slime dies',()=>{
 const m=new EnemyManager();m.ai=false
 const e=slime(m,'Purple'),hits=[]
 m.onStrike=h=>hits.push(h)
 assert(m.requestNatural(e,slimeSkills.Purple,player))
 for(let i=0;i<48;i++)m.step(16,player,500)
 assert.equal(m.poisonPools.length,1)
 assert(hits.length)
 e.hp=1
 m.damage(e,{owner:'player',id:1,hit:new Set(),type:'physical',raw:1000},'melee_1h',0)
 const previous=hits.length
 m.step(1000,player,500)
 assert.equal(hits.length,previous)
 assert.equal(m.poisonPools.length,0)
})
test('removing the last enemy synchronously clears pending species effects',()=>{
 const m=new EnemyManager()
 const e=slime(m,'Purple')
 assert(m.requestNatural(e,slimeSkills.Purple,player))
 m.ai=false
 for(let i=0;i<40;i++)m.step(16,player,500)
 assert.equal(m.poisonPools.length,1)
 m.skillImpacts.push({x:0,y:0,started:m.time})
 m.remove(e.id)
 assert.equal(e.naturalCast,undefined)
 assert.equal(m.poisonPools.length,0)
 assert.equal(m.skillImpacts.length,0)
})
test('manual Tail Sweep rejects the unauthored rear side without flipping the Dragon',()=>{
 const m=new EnemyManager(),e=dragon(m)
 e.facing=1
 const tail=dragonSkills.find(d=>d.action==='attack_tail')
 assert(!m.requestNatural(e,tail,{...player,x:-100}))
 assert.equal(e.facing,1)
 assert(m.requestNatural(e,tail,{...player,x:100}))
})
test('temporary auto spawn covers all twelve classes on both humanoid species',()=>{
 const result=new Set()
 for(let i=0;i<200;i++){
  const m=new EnemyManager()
  m.autoSpawn=true;m.rng=()=>.5+(i+.5)/400
  m.step(16,player,500)
  const actor=m.list[0]
  result.add(actor.config.species+'/'+actor.config.profile)
  assert(actor.weapon&&actor.clip)
 }
 assert.equal(result.size,24)
})
test('out-of-detection ranged hit does not bypass the existing pursuit leash',()=>{
 const m=new EnemyManager()
 const e=m.spawn({species:'Goblin',profile:'Warrior',kit:'sword',level:30,rank:'Elite',tier:3},0)
 const outside={...player,x:420}
 m.step(16,outside,900)
 const hp=e.hp
 m.damage(e,{owner:'player',id:7,hit:new Set(),type:'physical',raw:5},'bow',outside.x)
 assert(e.hp<hp)
 m.step(16,outside,900)
 assert.equal(e.target,false)
 m.step(16,{...player,x:295},900)
 assert(e.target)
 m.step(16,{...player,x:651},900)
 assert.equal(e.target,false)
 assert(e.homeward)
})
test('Tail Sweep uses mirrored active tail anchors without a full-body hurt area',()=>{
 const m=new EnemyManager(),e=dragon(m)
 e.play('attack_tail','Attack')
 e.frame=e.clip.active[0][0]-1
 for(const facing of [-1,1]){
  e.facing=facing
  const box=e.hitbox
  assert(box)
  assert.equal(box.x+box.w/2,e.local(e.pose.tail).x)
  assert(box.w<e.radius)
  assert((box.x+box.w/2-e.x)*facing>0)
 }
})
