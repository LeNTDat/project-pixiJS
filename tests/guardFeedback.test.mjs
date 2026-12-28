import test from 'node:test'
import assert from 'node:assert/strict'
import {moveMaterial,restoreTreasure,addMaterials} from '../src/pixi/treasure.ts'
import {GuardWindow,Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {createCombat} from '../src/pixi/combat.ts'
import {combos} from '../src/pixi/balance.ts'
import {ranks} from '../src/pixi/enemyStats.ts'
import {powers} from '../src/pixi/content.ts'
import poses from '../src/assets/guard/poses.json' with {type:'json'}

test('material slots conserve quantities through partial merge, invalid drop, swap, pickup and reload',()=>{
 const start={copper:52,materials:[{id:'green_core',count:95},{id:'green_core',count:11},{id:'orc_ear',count:2}]}
 const t=moveMaterial(moveMaterial(moveMaterial(start,1,0),1,15),15,2)
 for(const i of [-1,1.2,16,NaN])assert.equal(moveMaterial(t,2,i),t)
 assert.equal(moveMaterial(t,2,0),t)
 assert.deepEqual(restoreTreasure(JSON.parse(JSON.stringify(t))),t)
 assert.deepEqual(t.materials.map(x=>x?.count??0),[99,0,7,...Array(12).fill(0),2])
 assert.equal(addMaterials(t.materials,'blue_core',9).items[1].count,9)
 assert.equal(start.materials[1].count,11)
})

const player={x:0,y:0,height:88,rollMs:-1,guard:'none',facing:1}
const attack=(owner='dummy')=>({owner,id:1,hit:new Set(),raw:20,type:'physical'})
for(const facing of [-1,1])for(const age of [149,150,899]){
 test('single heavy block '+age+'ms facing '+facing,()=>{
  const a=new Encounter(trainingDefaults,()=>{},()=>.5)
  const window=new GuardWindow(),hits=[]
  window.activate(0,150,3000)
  const p={...player,facing,defense:{item:'shield',window,now:age,holdAt:0,heavy:perfect=>hits.push(perfect)}}
  const hit=side=>a.contact(attack(),'player',p,0,{x:side*50,y:-44})
  assert.equal(hit(-facing).result,'HIT')
  const blocked=hit(facing),normal=hit(facing)
  assert.equal(normal.result,'HIT')
  assert.deepEqual(hits,[age<150])
  assert.equal(blocked.damage,age<150?0:Math.round(normal.channels.physical*.5))
  window.release();window.activate(2999,150,3000);assert(!window.active(2999))
  window.activate(3000,150,3000);assert(window.active(3000))
 })
}
for(const main of Object.keys(poses))test(main+' guard and direct final combo',()=>{
 const c=createCombat(()=>{})
 const plan=combos[main]
 assert.equal(plan.steps.length,main==='great_hammer'?2:3)
 assert.equal(poses[main].length,main==='polearm'?5:main==='great_hammer'?27:23)
 assert(c.press({main,enabled:true,off:'none',motion:'slash'},undefined,true))
 assert.equal(c.currentStep,plan.steps.at(-1))
})
test('registered full set visual types preserve manual and passive triggers',()=>{
 assert.deepEqual(powers.map(p=>[p.auraType,p.passive,p.cd]),[['hybrid',true,300],['offensive',false,120],['hybrid',false,90],['offensive',false,60],['defensive',true,75]])
})
for(const [species,profile,kit] of [['Slime','Green','natural'],['Goblin','Warrior','sword'],['Orc','Berserker','smash'],['Dragon','Fire Dragon','natural']]){
 test(species+' resolved damage and DOT feedback for all ranks',()=>{
  for(const rank of ranks){
   const a=new Encounter(trainingDefaults,()=>{},()=>.5),m=a.enemies,events=[]
   m.ai=false
   const e=m.spawn({species,profile,level:1,rank,kit},120,true)
   m.onFeedback=(...args)=>events.push(args)
   const before=e.hp
   m.damage(e,{...attack('player'),channels:{fire:5}},'melee_1h',0)
   assert.equal(events[0][0],e)
   assert.equal(events[0][2],before-e.hp)
   assert(events[0][3].physical>0&&events[0][3].fire>0)
   e.effects.build('poison',0,true)
   a.step(25,player,960,-600)
   assert(events.some(row=>row[1]==='DOT'&&row[2]>0&&row[3].poison>0))
  }
 })
}

test('normal heavy guard uses 20% elemental mitigation, stamina overflow and exclusive expiry',()=>{
 const run=(now,stamina,guard=true)=>{
  const a=new Encounter(trainingDefaults,()=>{},()=>.5)
  const window=new GuardWindow()
  window.activate(0,150,3000)
  a.stamina.value=stamina
  const p={...player,defense:guard?{item:'shield',window,now,holdAt:0,heavy:()=>{}}:undefined}
  return a.contact({...attack(),type:'fire'},'player',p,0,{x:50,y:-44})
 }
 const raw=run(300,100,false).channels.fire
 assert.equal(run(300,100).channels.fire,raw*.8)
 assert.equal(run(300,1).spent,1)
 assert.equal(run(300,0).result,'HIT')
 assert.equal(run(900,100).result,'HIT')
 assert.equal(run(-1,100).result,'HIT')
})
