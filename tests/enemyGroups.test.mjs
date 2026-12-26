import test from 'node:test'
import assert from 'node:assert/strict'
import {EnemyManager} from '../src/pixi/enemies.ts'
import {groupPlan,groupRoles,nearby,supportPriority} from '../src/pixi/enemyGroups.ts'

const player={x:0,y:0,height:89,guard:'none',rollMs:-1,facing:1}
function member(m,profile,x,tier=4,groupId='A',species='Goblin',kit='sword'){
 const e=m.spawn({species,profile,kit,tier,groupId,level:20,rank:'Elite'},x,true)
 e.target=true;e.brain.lastX=0
 return e
}
const plan=(e,m,reach=65,bound=400)=>groupPlan(e,m.list,m.time,bound,reach,false)
test('tier separation, protected ally side and cached flanks are independent of group leaders',()=>{
 const m=new EnemyManager()
 const a=member(m,'Warrior',-40,1),b=member(m,'Defender',-56,2)
 const s=member(m,'Shaman',-130,3,'A','Goblin','staff1')
 assert.equal(plan(a,m),undefined)
 assert.match(plan(b,m).reason,/spacing/)
 b.changeTier(3);b.target=true;b.brain.lastX=0
 const cover=plan(b,m)
 assert.equal(cover.protect,s.id)
 assert(cover.offset>s.x&&cover.offset<0)
 const rogue=member(m,'Rogue',-65,4,'A','Goblin','dagger')
 const first=plan(rogue,m)
 assert(first.offset>0)
 rogue.tactic=first;rogue.x=20
 assert.equal(plan(rogue,m),first)
 assert.equal(Object.keys(groupRoles).length,12)
})
test('adaptive side switch uses observed memory and rejects out-of-bounds or unseen targets',()=>{
 const m=new EnemyManager(),a=member(m,'Warrior',-30,5),b=member(m,'Warrior',-50)
 assert.equal(plan(a,m).offset,undefined)
 a.brain.memory.push(...Array.from({length:3},()=>({kind:'guard',at:0})))
 assert.match(plan(a,m).reason,/observed defense/)
 assert(plan(a,m).offset>0)
 assert.equal(plan(a,m,65,5).offset,undefined)
 a.target=false
 assert.equal(plan(a,m),undefined)
 b.x=500
 assert.equal(nearby(a,m.list).length,0)
})
test('explicit groups stay separate, and Slime and Dragon do not join humanoid maneuvers',()=>{
 const m=new EnemyManager()
 const a=member(m,'Defender',-50,4)
 member(m,'Shaman',-65,4,'B','Goblin','staff1')
 member(m,'Shaman',-65,4,'A','Orc','staff1')
 assert.equal(nearby(a,m.list).length,0)
 const slime=member(m,'Pink',-50,5,'A','Slime','natural')
 member(m,'Green',-55,5,'A','Slime','natural')
 assert.equal(plan(slime,m).role,'Natural spacing')
 assert.equal(plan(slime,m).protect,undefined)
 const dragon=member(m,'Fire Dragon',-50,5,'A','Dragon','natural')
 assert.equal(plan(dragon,m),undefined)
})
test('two Shaman do not reserve the same healing target; original resource and effect gates apply',()=>{
 const m=new EnemyManager()
 const a=member(m,'Shaman',-35,3,'A','Goblin','staff1'),b=member(m,'Shaman',-40,3,'A','Goblin','staff1')
 const hurt=member(m,'Warrior',-50)
 a.tactic=plan(a,m)
 assert(supportPriority(a,'shaman.healing')>supportPriority(a,'shaman.empower'))
 hurt.hp=hurt.stats.maxHealth*.45
 assert(m.requestSkill(a,'shaman.healing',player))
 const mana=b.mp,st=b.stamina
 assert(!m.requestSkill(b,'shaman.healing',player))
 assert.equal(b.mp,mana)
 assert.equal(b.stamina,st)
 m.ai=false
 m.step(1000,player,400)
 assert(hurt.hp>hurt.stats.maxHealth*.45)
})
test('coordinate lifecycle clears stale plans without affecting individual detection',()=>{
 const m=new EnemyManager();m.autoSkills=false
 const a=member(m,'Defender',-50),b=member(m,'Shaman',-100,3,'A','Goblin','staff1')
 m.step(16,player,400)
 assert.equal(a.tactic?.protect,b.id)
 m.damage(b,{owner:'player',raw:99999,id:345,hit:new Set(),type:'physical'},'hammer',0)
 assert(!b.alive)
 m.step(16,player,400)
 m.remove(b.id)
 assert(!a.tactic&&a.target)
 m.step(50,{...player,x:5000},400)
 assert(!a.target&&!a.tactic)
 m.step(50,player,400)
 assert(a.target)
 m.groupCoordination=false;m.resetGroup(a)
 assert(!a.tactic&&a.target)
})


test('backline allies spread within weapon distance instead of reserving one firing lane',()=>{
 const m=new EnemyManager()
 const a=member(m,'Archer',-175,4,'A','Goblin','bow')
 const b=member(m,'Archer',-183,4,'A','Goblin','bow')
 a.tactic=groupPlan(a,m.list,0,400,245,true)
 b.tactic=groupPlan(b,m.list,0,400,245,true)
 assert(a.tactic.offset<0&&b.tactic.offset<0)
 assert(Math.abs(a.tactic.offset-b.tactic.offset)>=20)
 assert(Math.abs(a.tactic.offset)<245&&Math.abs(b.tactic.offset)<245)
})

