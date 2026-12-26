import test from 'node:test'
import assert from 'node:assert/strict'
import {Enemy,EnemyManager} from '../src/pixi/enemies.ts'
import {classes,colors,kits,ranks} from '../src/pixi/enemyStats.ts'
import {baseKey,catalog,compatibleOff,instance,mainSlot,offSlot} from '../src/pixi/inventory.ts'
import {createInstance} from '../src/pixi/equipmentData.ts'

const player={x:0,y:0,height:89,guard:'none',rollMs:-1,facing:1}
const spawn={species:'Goblin',profile:'Rogue',kit:'dagger',level:10,rank:'Elite',tier:3}
const roster=[
 ...colors.map(profile=>['Slime',profile]),
 ...['Goblin','Orc'].flatMap(species=>classes.map(profile=>[species,profile])),
 ['Dragon','Fire Dragon'],
]

test('the requested species, class, rank, tier and level grid constructs legal runtime actors',()=>{
 let id=0
 for(const [species,profile] of roster)for(const rank of ranks)
 for(let tier=1;tier<=5;tier++)for(const level of [1,5,10,15,20,25,30,35,40]){
  const enemy=new Enemy(++id,{species,profile,rank,level,tier,kit:kits(species,profile)[0],equipmentSeed:id*613},45,true)
  assert.ok(enemy.clip.loop)
  assert.equal(enemy.frame,0)
  assert.equal(enemy.hp,enemy.stats.maxHealth)
  assert.equal(enemy.mp,enemy.stats.maxMana)
  assert.equal(enemy.stamina,enemy.stats.maxStamina)
  assert.ok(Object.values(enemy.stats.res).every(Number.isFinite))
  if(!enemy.equipment){
   assert.ok(species==='Slime'||species==='Dragon')
   continue
  }
  const inv=enemy.equipment.inv,main=instance(inv,mainSlot),off=instance(inv,offSlot)
  assert.equal(enemy.weapon,baseKey(main.definition))
  assert.ok(!off||compatibleOff(main.definition,catalog[off.definition]))
  assert.ok(inv.items.every(item=>item.requiredLevel<=level&&item.durability>0))
  assert.ok(enemy.carriedWeight>=0&&Number.isFinite(enemy.loadRatio))
 }
 assert.equal(id,9450)
})

test('a generated compatible shield can use the species guard stance when its weapon atlas has none',()=>{
 const m=new EnemyManager()
 const e=m.spawn({...spawn,equipmentSeed:4,reserve:false},42,true)
 const inv=e.equipment.inv
 const dagger=createInstance('guard-dagger','dagger',catalog.dagger)
 const shield=createInstance('guard-shield','shield',catalog.shield)
 inv.items=[dagger,shield];inv.positions.fill(null)
 inv.positions[mainSlot]=dagger.id;inv.positions[offSlot]=shield.id
 e.config.kit='dagger';e.refreshEquipment()
 assert.equal(e.atlas.states.guard,undefined)
 assert.equal(e.weapon,'dagger')
 assert.equal(e.shield,true)
 assert.ok(e.guardVisual.atlas.states.guard)
 e.play('guard','Block')
 for(let i=0;i<60;i++){
  m.step(16,player,500)
  assert.ok(e.clip&&e.frame>=0&&e.frame<e.clip.ms.length)
 }
 assert.equal(e.weapon,'dagger')
 assert.equal(instance(inv,offSlot),shield)
})

test('removal clears owner VFX, temporary equipment state and ally references independently of other actors',()=>{
 const m=new EnemyManager()
 const e=m.spawn({...spawn,equipmentSeed:4},42,true)
 const ally=m.spawn({...spawn,equipmentSeed:8},60,true)
 const p=e.power
 ally.healing=e
 ally.tactic={protect:e.id}
 e.target=true
 p.echo('Cleanup fixture',1,'fire',100)
 p.marks.push({x:e.x,end:100,source:'Cleanup fixture',type:'fire'})
 m.skillImpacts.push({owner:e.id,x:e.x,y:0,started:0},{owner:ally.id,x:ally.x,y:0,started:0})
 m.remove(e.id)
 assert.equal(ally.healing,undefined)
 assert.equal(ally.tactic,undefined)
 assert.equal(e.power,undefined)
 assert.equal(p.pending.length,0)
 assert.equal(p.marks.length,0)
 assert.deepEqual(m.skillImpacts.map(i=>i.owner),[ally.id])
 assert.deepEqual(m.list,[ally])
})

test('removal during asset preparation cannot publish a stale actor into a fresh encounter',async()=>{
 const m=new EnemyManager(),finishes=[]
 m.prepare=()=>new Promise(resolve=>finishes.push(resolve))
 const a=m.spawn(spawn,42,true)
 assert.equal(a.ready,false)
 m.step(400,player,500)
 assert.equal(a.frame,0)
 m.clear()
 const b=m.spawn(spawn,45,true)
 finishes[0]()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(a.ready,false)
 assert.equal(a.removed,true)
 assert.deepEqual(m.list,[b])
 finishes[1]()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(b.ready,true)
 m.step(16,player,500)
 assert.ok(b.frame>=0&&b.frame<b.clip.ms.length)
})
