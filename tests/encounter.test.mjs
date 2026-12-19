import { cursorFacing, shieldCovers, unit, rigAngle, rotate } from '../src/pixi/aim.ts'
// node --experimental-strip-types --test tests/encounter.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { derive, attributes, dodging, resolve, swept, sweptBlade, melee, shots } from '../src/pixi/rules.ts'
import { GuardWindow, Encounter, trainingDefaults } from '../src/pixi/encounter.ts'

const stats = derive(attributes)
const player = {x:0,y:0,height:88,rollMs:-1,guard:'none',facing:1}
function setup(extra={},random=.5) {
  const events=[]
  const arena=new Encounter({...trainingDefaults,...extra},e=>events.push(e),()=>random)
  const step=(ms,p=player)=>arena.step(ms,p,250,-200)
  step(0)
  return {arena,step,events}
}
test('attributes, health and mana limits',()=>{
  assert.deepEqual(stats,{criticalChance:10,criticalDamage:150,knockbackResistance:15,maxHealth:100,physicalDefense:20,hpRegenPerSecond:.7,manaRegenPerSecond:2,affinity:'neutral',extra:{},res:{fire:0,earth:0,electric:0,wind:0,ice:0,water:0},meleeDamageBonus:15,carryWeight:40,movementMultiplier:1,dodgeInvulnerabilityMs:240,rangedAccuracy:85,rangedDamageBonus:12,magicalDamageBonus:15,maxMana:50})
  const {arena}=setup()
  arena.configure({...trainingDefaults,player:{...attributes,CON:0,INT:0,AGI:150}})
  assert.deepEqual(arena.vitals,{health:50,mana:20,dummyHealth:100})
  assert.equal(arena.stats.movementMultiplier,1.5)
  assert.equal(arena.stats.dodgeInvulnerabilityMs,320)
})
test('every projectile sweeps at low FPS, snapshots offense and charges once',()=>{
  for(const [kind,spec] of Object.entries(shots)) for(const dir of [-1,1]){
    const {arena,step,events}=setup({position:dir*110})
    arena.begin()
    for(let i=0;i<2;i++) arena.release(kind,{x:0,y:-41},dir)
    assert.equal(arena.shots.length,1)
    assert.equal(arena.vitals.mana,50-spec.cost)
    arena.configure({...arena.config,player:{...attributes,DEX:0,INT:0}})
    step(1000)
    assert.equal(arena.vitals.dummyHealth,100-Math.round((spec.base+(kind==='staff'?17:kind==='shuriken'?10:spec.cost?15:12))/(spec.cost?1:1.2)))
    assert.equal(events.length,1)
    assert.equal(arena.shots.length,0)
  }
})
test('one accuracy roll per contact and no self-hit',()=>{
  const {arena,step,events}=setup({},.9)
  arena.begin();arena.release('bow',{x:0,y:-45},1)
  assert.equal(resolve(arena.shots[0],'player',stats,false,'none',false),undefined)
  step(500);step(500)
  assert.deepEqual(events.map(x=>x.message),['MISS'])
  assert.equal(arena.vitals.dummyHealth,100)
  assert(!swept({x:0,y:2},{x:300,y:2},{x:30,y:-50,w:10,h:10},1))
})
test('all melee profiles, one hit across swept frames',()=>{
  const blade=y=>({hand:{x:50,y},tip:{x:160,y},radius:2})
  assert(sweptBlade(blade(-100),blade(10),{x:95,y:-60,w:10,h:10}))
  for(const [name,base] of Object.entries(melee)){
    const {arena,events}=setup()
    arena.begin();arena.openWindow(name);arena.swing(blade(-100));arena.swing(blade(10));arena.swing(blade(-45))
    arena.closeWindow();arena.swing(blade(-45))
    assert.equal(events.length,1)
    assert.equal(arena.vitals.dummyHealth,100-Math.round((base+15)/1.2))
  }
})
test('dodge boundaries and front/rear active reductions for both types',()=>{
  assert.deepEqual([79,80,319,320].map(t=>dodging(t,stats)),[false,true,true,false])
  for(const kind of ['bow','staff']) for(const guard of ['shield','spellbook']) for(const facing of [1,-1]){
    const {arena,step,events}=setup({mode:kind})
    step(1900);assert(arena.warning>0);step(500);step(500,{...player,guard,facing})
    const reduction=facing<0&&guard==='shield'?0:(kind==='bow')===(guard==='shield')?.7:.35
    assert.equal(arena.vitals.health,100-Math.round((kind==='bow'?24:39)*(1-reduction)/(kind==='bow'?1.2:1)))
    assert.match(events[0].message,facing===1||guard==='spellbook'?/GUARD/:/HIT/)
  }
  const {step,events}=setup({mode:'bow'},.99)
  step(2400);step(300,{...player,rollMs:80})
  assert.equal(events[0].message,'DODGE')
})
test('insufficient mana, death, reset, expiration and arena exit',()=>{
  const {arena,step,events}=setup({mode:'staff'})
  arena.vitals.mana=4;arena.begin();arena.release('wand',{x:0,y:0},1)
  assert.equal(arena.shots.length,0);assert.equal(events[0].message,'LOW MANA')
  arena.vitals.health=1;step(2400);step(500);assert.equal(arena.vitals.health,0)
  arena.begin();arena.release('bow',{x:0,y:-10},1);assert.equal(arena.shots.length,0)
  arena.reset();assert.equal(arena.vitals.health,100)
  arena.begin();arena.release('bow',{x:0,y:-20},-1);step(1000);assert.equal(arena.shots.length,0)
  arena.begin();arena.release('bow',{x:0,y:-20},-1);arena.shots[0].lifetime=.01;step(15);assert.equal(arena.shots.length,0)
})


test('guard startup, exclusive expiry, cooldown and release',()=>{
  const window=new GuardWindow()
  window.activate(0,150,500)
  assert.deepEqual([0,149,150,151].map(t=>window.active(t)),[true,true,false,false])
  window.release()
  assert(!window.active(80))
  window.activate(499,150,500)
  assert(!window.active(499))
  window.activate(500,150,500)
  assert(window.active(500))
})
test('contact within tick, all shots, direction, priority and consumption',()=>{
  for(const kind of Object.keys(shots)) for(const age of [149,150,151]) {
    const {arena,step,events}=setup({mode:kind})
    step(2400)
    const shot=arena.shots[0]
    const travel=(shot.x-12-shots[kind].radius)/-shot.vx*1000
    const window=new GuardWindow()
    window.activate(0,150,500)
    step(travel+20,{...player,defense:{item:'shield',window,now:age+20,holdAt:110}})
    assert.equal(events[0].message.split(' ')[0],age<150?'BLOCK':'GUARD')
    assert.equal(arena.shots.length,0)
  }
  for(const [roll,front,rng,expected] of [[100,true,1,'DODGE'],[-1,true,1,'MISS'],[-1,false,0,'HIT']]){
    const attack={owner:'dummy',hit:new Set(),raw:20,type:'physical',accuracy:85}
    assert.equal(resolve(attack,'player',stats,roll>0,'shield',front,()=>rng,true).result,expected)
  }
})
test('frontal melee blocked once, rear bypasses defense',()=>{
  for(const raw of [10,12,14,22,28]) for(const side of [-1,1]){
    const {arena,events}=setup()
    const window=new GuardWindow()
    window.activate(0,150,500)
    const attack={id:1,owner:'dummy',hit:new Set(),raw,type:'physical'}
    const b={hand:{x:25,y:-35},tip:{x:0,y:-35},radius:3}
    for(let i=0;i<2;i++) arena.receiveMelee(attack,b,b,side*40,{...player,defense:{item:'shield',window,now:80,holdAt:110}})
    assert.equal(events.length,1)
    assert.equal(events[0].message.split(' ')[0],side>0?'BLOCK':'HIT')
  }
})

test('stationary pointer, crossing and three-pixel hysteresis',()=>{
  let facing=1
  assert.deepEqual([8,3,1,0,-3,-4,2,-1,3,4].map(dx=>facing=cursorFacing(dx,facing,3)),
    [1,1,1,1,1,-1,-1,-1,-1,1])
})
test('all projectile directions preserve launch speed and follow configured gravity',()=>{
  for(const kind of Object.keys(shots)) for(const [x,y] of [[0,0],[0,1],[0,-1],[3,-4],[-5,-2],[-1,0]]) {
    const {arena,step}=setup()
    const target={x,y:y-50}
    arena.begin();arena.release(kind,{x:0,y:-50},-1,target)
    const shot=arena.shots[0]
    const {vx,vy,gravity}=shot
    target.x=99
    step(10)
    const d=unit(x,y,-1)
    step(10)
    if(gravity){
      assert(Math.abs(Math.hypot(vx,vy)-shots[kind].speed)<1e-6)
      assert(Math.abs(shot.y+50-vy*.02-gravity*.0002)<1e-6)
      assert(Math.abs(shot.vy-vy-gravity*.02)<1e-6)
      continue
    }
    assert(Math.abs(shot.y+50-d.y*shots[kind].speed*.02)<1e-6)
    assert(Math.abs(shot.x-d.x*shots[kind].speed*.02)<1e-6)
    assert.equal(shot.vx,d.x*shots[kind].speed)
    assert.equal(shot.vy,d.y*shots[kind].speed)
    assert(Math.abs(Math.hypot(shot.vx,shot.vy)-shots[kind].speed)<1e-6)
  }
  const {arena,step}=setup()
  arena.begin();arena.release('crossbow',{x:0,y:-120},1,{x:110,y:-35})
  step(400)
  assert(arena.vitals.dummyHealth<100 && !arena.shots.length)
})
test('guard arcs, rear constraint and omnidirectional normal and timed spellbook',()=>{
  for(const facing of [1,-1]) for(const degrees of [-180,-90,-60.01,-60,0,60,60.01,90,180]){
    const a=degrees*Math.PI/180
    const from={x:facing*Math.cos(a),y:Math.sin(a)}
    const covered=shieldCovers(facing,{x:facing,y:0},from,120)
    assert.equal(covered,Math.abs(degrees)<=60)
    assert.equal(shieldCovers(facing,from,from,120),Math.abs(degrees)<=90)
    for(const item of ['shield','spellbook']) for(const timed of [true,false]) {
      const attack={owner:'dummy',raw:40,hit:new Set(),type:'fire'}
      const hit=resolve(attack,'player',stats,false,item,covered,()=>0,timed)
      assert.equal(hit.result,covered||item==='spellbook'?(timed?'BLOCK':'GUARD'):'HIT')
    }
  }
})
test('rotated muzzle and hand stay on the sight line at extreme angles',()=>{
  for(const target of [[0,-200],[0,200],[150,5],[-150,-120]]){
    const angle=rigAngle(target,[0,0],[36,6],0)
    const [x,y]=rotate([36,6],[0,0],angle)
    const [u,v]=rotate([12,6],[0,0],angle)
    assert(Math.abs((target[0]-x)*(y-v)-(target[1]-y)*(x-u))<1e-6)
    assert(Math.abs(Math.hypot(x-u,y-v)-24)<1e-6)
  }
})

test('high shots clear the dummy across multiple ticks',()=>{
  for(const kind of Object.keys(shots)){
    const {arena,step}=setup()
    arena.begin();arena.release(kind,{x:20,y:-60},1,{x:110,y:-165})
    for(let i=0;i<100;i++) step(10)
    assert.equal(arena.vitals.dummyHealth,100)
    assert.equal(arena.shots.length,0)
  }
})
