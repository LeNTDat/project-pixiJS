// node --experimental-strip-types --test tests/encounter.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { derive, attributes, dodging, resolve, swept, sweptBlade, melee, shots } from '../src/pixi/rules.ts'
import { Encounter, trainingDefaults } from '../src/pixi/encounter.ts'

const stats = derive(attributes)
const player = {x:0,y:0,height:88,rollMs:-1,guard:'none',facing:1}
function setup(extra={},random=0) {
  const events=[]
  const arena=new Encounter({...trainingDefaults,...extra},e=>events.push(e),()=>random)
  const step=(ms,p=player)=>arena.step(ms,p,250,-200)
  step(0)
  return {arena,step,events}
}
test('attributes, health and mana limits',()=>{
  assert.deepEqual(stats,{maxHealth:100,physicalDefense:20,magicalDefense:20,meleeDamageBonus:15,carryWeight:40,movementMultiplier:1,dodgeInvulnerabilityMs:240,rangedAccuracy:85,rangedDamageBonus:12,magicalDamageBonus:15,maxMana:50})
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
    assert.equal(arena.vitals.dummyHealth,100-Math.round((spec.base+(spec.cost?15:12))/1.2))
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
    const reduction=facing<0?0:(kind==='bow')===(guard==='shield')?.7:.35
    assert.equal(arena.vitals.health,100-Math.round((kind==='bow'?24:37)*(1-reduction)/1.2))
    assert.match(events[0].message,facing===1?/BLOCKED/:/HIT/)
  }
  const {step,events}=setup({mode:'bow'},.99)
  step(2400);step(300,{...player,rollMs:80})
  assert.equal(events[0].message,'DODGED')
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

