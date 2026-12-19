import {test} from 'node:test'
import assert from 'node:assert/strict'
import {elements,multiplier} from '../src/pixi/elements.ts'
import {attributes,derive,resolve} from '../src/pixi/rules.ts'
import {Encounter,trainingDefaults,GuardWindow} from '../src/pixi/encounter.ts'
import {Effects,config,statuses} from '../src/pixi/status.ts'
import {drop,pickup,tickGround,groundVisible} from '../src/pixi/ground.ts'
import {addItem,starter,restore,weights,mainSlot} from '../src/pixi/inventory.ts'
const stats=derive(attributes)
const beats={earth:'electric',electric:'wind',wind:'ice',ice:'water',water:'fire',fire:'earth'}
for(const a of elements)test(a+' against every affinity',()=>{
  assert.equal(multiplier(a,'neutral'),1)
  for(const b of elements)assert.equal(multiplier(a,b),beats[a]===b?1.25:beats[b]===a?.75:1)
})
const attack=(extra={})=>({id:1,owner:'dummy',type:'fire',raw:10,hit:new Set(),...extra})
test('mixed defense, clamping, wet, crit and guard',()=>{
  const s=derive(attributes)
  s.res.fire=100;s.res.water=-100
  const hit=resolve(attack({channels:{physical:120,water:100},criticalChance:100,criticalDamage:200}),'player',s,false,'none',true)
  assert.equal(hit.damage,504)
  assert.equal(hit.channels.physical,200)
  assert.equal(hit.channels.water,300)
  assert.equal(resolve(attack({raw:100}),'player',s,false,'spellbook',false).damage,6)
  const arena=setup()
  arena.effects.player.build('wet',0,true)
  strike(arena,attack({type:'electric'}))
  assert.equal(arena.vitals.health,88)
  assert.equal(arena.stats.res.electric,0)
})
for(const key of statuses)test(key+' threshold, immunity, expiry and decay',()=>{
  const fx=new Effects(),c=config[key]
  assert(Object.isFrozen(c))
  for(let i=0;i<100/c.amount-1;i++)fx.build(key)
  assert.equal(fx.meters[0].value,100-c.amount)
  fx.build(key,27)
  assert.equal(fx.remaining(key),c.duration)
  fx.tick(1);fx.build(key)
  assert.equal(fx.meters[0].value,0)
  assert.equal(fx.remaining(key),c.duration-1)
  fx.tick(c.duration-1)
  assert.equal(fx.meters.length,0)
  fx.build(key);fx.tick(3000);assert.equal(fx.meters[0].value,c.amount)
  fx.tick(150);assert.equal(fx.meters[0].value,c.amount-1.5)
  fx.tick(6000);assert.equal(fx.meters.length,0)
})
test('independent locks and derived modifiers',()=>{
  const fx=new Effects()
  for(const key of ['bind','slow','confuse','trembling'])fx.build(key,0,true)
  assert.equal(fx.direction(1),0);assert(fx.canAttack)
  assert.equal(fx.attackSpeed,.75)
  fx.tick(2500);assert.equal(fx.speed,.7)
  fx.build('confuse',0,true);assert.equal(fx.direction(1),-1)
  fx.tick(500);assert.equal(fx.attackSpeed,1)
  for(const key of ['paralyze','frozen','overbalance']){
    fx.build(key,0,true);assert(!fx.canAttack);assert(fx.rooted)
    fx.tick(config[key].duration);assert(fx.canAttack)
  }
  assert.equal(fx.direction(1),1)
})
const player={x:0,y:0,height:88,rollMs:-1,guard:'none',facing:1}
const blade={hand:{x:0,y:-40},tip:{x:20,y:-40},radius:2}
function setup(){return new Encounter(structuredClone(trainingDefaults),()=>{},()=>.7)}
function strike(a,hit,props={}){a.receiveMelee(hit,blade,blade,10,{...player,...props})}
function step(a,ms){a.step(ms,player,500,-300)}
test('dodge, timed guard, miss and zero damage never build. Normal guard and crit build once',()=>{
  const a=setup(),fx=a.effects.player
  const window=new GuardWindow();window.activate(0,100,300)
  strike(a,attack(),{rollMs:100})
  strike(a,attack(),{defense:{window,item:'shield',holdAt:90,now:10}})
  strike(a,attack({accuracy:0}))
  strike(a,attack({raw:.1}),{guard:'spellbook'})
  fx.build('blind',0,true)
  a.effects.dummy.build('blind',0,true)
  strike(a,attack());a.effects.dummy.clear();fx.tick(3000)
  assert.equal(fx.meters.length,0)
  const hit=attack({criticalChance:100,raw:30,channels:{fire:3}})
  strike(a,hit,{guard:'shield'});strike(a,hit)
  assert.deepEqual(fx.meters.map(m=>m.value),[25,20])
})
test('regen delays, fractional time, burn, spend, defeat and reset',()=>{
  const a=setup()
  strike(a,attack());step(a,5000);assert.equal(a.vitals.health,90)
  a.effects.player.build('burn',0,true)
  step(a,500);assert.equal(a.vitals.health,90.175)
  a.begin();a.release('wand',{x:0,y:-40},1)
  step(a,1500);assert.equal(a.vitals.mana,45)
  step(a,250);assert.equal(a.vitals.mana,45.5)
  strike(a,attack({raw:200}));step(a,6000)
  assert.equal(a.vitals.health,0);assert.equal(a.effects.player.meters.length,0)
  a.reset();assert.equal(a.vitals.health,100);assert.equal(a.vitals.mana,50)
})
test('fractional poison and ignite cannot trigger buildup',()=>{
  const a=setup()
  for(let n=0;n<5;n++)a.effects.player.hit({fire:25,earth:1})
  for(let n=0;n<60;n++)step(a,100)
  assert(Math.abs(a.vitals.health-86.75)<1e-8)
  assert.deepEqual(a.effects.player.meters,[])
})
test('ground identity, weight, distance, timeout, full bag and empty save',()=>{
  const inventory=starter(),id=inventory.positions[mainSlot]
  const item=inventory.items.find(i=>i.id===id)
  item.metadata={seed:9}
  const w=drop({inventory,ground:[]},mainSlot,id,0)
  assert.equal(drop(w,mainSlot,id,0),undefined)
  assert.equal(weights(inventory,stats).total-weights(w.inventory,stats).total,3)
  assert.equal(pickup(w,50,1),undefined)
  const back=pickup(w,30,40)
  assert.equal(back.inventory.items.at(-1),item)
  assert.equal(weights(back.inventory,stats).total,weights(inventory,stats).total)
  assert.equal(pickup(back,0,0),undefined)
  while(w.inventory.positions.slice(0,16).includes(null))w.inventory=addItem(w.inventory,'wand')
  assert.equal(pickup(w,0,0),undefined)
  assert.equal(w.ground[0].item,item)
  const last=tickGround(w.ground,9999)
  assert.equal(last.length,1);assert.equal(tickGround(last,1).length,0)
  assert.deepEqual(restore({...inventory,items:[],positions:inventory.positions.map(()=>null)}).items,[])
})

test('ground blink and ten seconds across fractional frames',()=>{
  assert(groundVisible(7900));assert(groundVisible(8000));assert(!groundVisible(8125))
  let ground=[{age:0,origin:'player_drop'}]
  for(let i=0;i<599;i++)ground=tickGround(ground,1000/60)
  assert.equal(ground.length,1)
  assert.equal(tickGround(ground,1000/60).length,0)
})
test('a poison tick restarts the complete HP delay',()=>{
  const a=setup()
  a.effects.player.build('poison',0,true)
  step(a,6000);step(a,5000)
  assert.equal(a.vitals.health,88)
  step(a,1000);assert.equal(a.vitals.health,88.7)
})
test('mixed element mapping, physical opt-out and fixed buildup',()=>{
  const a=setup()
  strike(a,attack({type:'physical'}))
  assert.deepEqual(a.effects.player.meters,[])
  strike(a,attack({raw:1,channels:Object.fromEntries(elements.map(k=>[k,1]))}))
  assert.deepEqual(Object.fromEntries(a.effects.player.meters.map(m=>[m.key,m.value])),
    {poison:20,bind:20,burn:25,ignite:20,wet:50,frozen:20,paralyze:20,blind:25})
})
