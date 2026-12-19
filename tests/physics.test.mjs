import test from 'node:test'
import assert from 'node:assert/strict'
import {Stamina,absorb,cost} from '../src/pixi/stamina.ts'
import {launch,fly} from '../src/pixi/trajectory.ts'
import {ballistics,gameplayDefaults} from '../src/pixi/balance.ts'
import {attributes,derive,resolve} from '../src/pixi/rules.ts'
import {starter,mainSlot} from '../src/pixi/inventory.ts'
import {tickGround,drop,pickup} from '../src/pixi/ground.ts'

for(const [kind,{speed,gravity}] of Object.entries(ballistics)){
  for(const angle of [0,30,45,60,80,89.99,90])test(kind+' '+angle+'° both directions and elevations',()=>{
    for(const sign of [-1,1])for(const vertical of [-1,1]){
      const x=angle===90?0:sign*120*Math.cos(angle*Math.PI/180)
      const y=vertical*120*Math.sin(angle*Math.PI/180)
      const v=launch(x,y,speed,gravity,sign)
      assert(Math.abs(Math.hypot(v.vx,v.vy)-speed)<1e-6)
      const p={x:0,y:0,...v,gravity},q={...p}
      const box={x:x-.5,y:y-.5,w:1,h:1}
      assert.notEqual(fly(p,1,box,0),false)
      let hit=false
      for(let i=0;i<60&&hit===false;i++)hit=fly(q,1/60,box,0)
      assert.notEqual(hit,false)
      assert(Math.hypot(p.x-q.x,p.y-q.y)<.01)
    }
  })
  test(kind+' unreachable fallback',()=>{
    for(const x of [-10000,0,10000]){
      const v=launch(x,-5000,speed,gravity,1)
      assert(Math.abs(Math.hypot(v.vx,v.vy)-speed)<1e-6)
      assert(v.vy<0)
    }
  })
}
test('run, exhaustion, motionless toggle, delay, recovery and denied spend',()=>{
  const s=new Stamina()
  s.running=true;s.tick(1000,false,false);assert.equal(s.value,100)
  s.tick(1000,true,false);assert.equal(s.value,92)
  s.tick(12000,true,false);assert.equal(s.value,0);assert(!s.running)
  assert(!s.spend(5));s.tick(750,false,false);assert.equal(s.value,0)
  s.tick(1000,true,false);assert.equal(s.value,10)
  s.tick(1000,false,false);assert.equal(s.value,25)
  s.spend(20);s.tick(1300,false,true);assert.equal(s.value,5)
  s.configure({...gameplayDefaults,stMax:4});assert.equal(s.value,4)
  assert.deepEqual(['dagger','fist','cestus','hammer','melee_2h','spear','polearm','bow','crossbow','shuriken','wand','staff'].map(k=>cost(k)),[5,5,5,10,20,14,14,8,10,5,0,0])
})
test('guard uses post-defense amounts and shares one stamina budget',()=>{
  assert.deepEqual(absorb(30,10,4),{damage:22,spent:4})
  const hit=(st,perfect=false,front=true,guard='shield')=>resolve({owner:'dummy',hit:new Set(),type:'physical',raw:120,channels:{fire:100}},'player',derive(attributes),false,guard,front,()=>1,perfect,st)
  assert.equal(hit(10).damage,180);assert.equal(hit(10).spent,10)
  assert.equal(hit(100).spent,52.5);assert.equal(hit(100).damage,95)
  assert.equal(hit(0).damage,200);assert.equal(hit(100,false,false).damage,200)
  assert.equal(hit(0,true).damage,0);assert.equal(hit(100,true,false,'spellbook').spent??0,0)
})
test('permanent loot becomes a new player drop after pickup',()=>{
  for(const origin of ['enemy_loot','world_spawn']){
    const inventory=starter(),id=inventory.positions[mainSlot]
    const world=drop({inventory,ground:[]},mainSlot,id,0)
    world.ground[0].origin=origin
    world.ground=tickGround(world.ground,100000)
    const back=pickup(world,0,0)
    assert.equal(back.ground.length,0)
    const again=drop(back,back.inventory.positions.indexOf(id),id,0)
    assert.equal(again.ground[0].origin,'player_drop')
    assert.equal(again.ground[0].age,0)
    assert.equal(tickGround(again.ground,10000).length,0)
  }
})

test('run toggles, failed actions and zero costs never restart recovery',()=>{
  const s=new Stamina()
  s.spend(20)
  for(let n=0;n<10;n++){
    s.running=!s.running
    assert(!s.spend(99))
    assert(s.spend(0))
    s.tick(70,false,false)
  }
  assert.equal(s.delay,50)
  s.tick(75,true,false)
  assert.equal(s.value,80.25)
  s.tick(1000,false,true)
  assert.equal(s.value,80.25)
  s.tick(100,false,false)
  assert.equal(s.value,81.75)
})

test('fractional run drain stops exactly at zero and cannot auto-restart',()=>{
  for(const fps of [30,60,144]){
    const s=new Stamina()
    s.running=true
    for(let frame=0;frame<12.5*fps;frame++)s.tick(1000/fps,true,false)
    assert.equal(s.value,0)
    assert.equal(s.running,false)
    s.tick(750,true,false)
    assert.equal(s.value,0)
    s.tick(500,true,false)
    assert.equal(s.value,5)
    assert.equal(s.running,false)
  }
})
