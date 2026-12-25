// Run with node scripts/compare-enemy-ai.mjs. Each row aggregates independent encounters.
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'
import {tiers} from '../src/pixi/enemyAI.ts'
const runs=12,step=20,duration=10000
const scenarios=['stationary','light','heavy','ranged','guard','moving']
const round=x=>Math.round(x*100)/100
const rows=[]
for(let tier=1;tier<=5;tier++)for(const scenario of scenarios){
 const totals={attempts:0,hits:0,dodge:0,dodged:0,block:0,blocked:0,perfect:0,perfected:0,
  exhausted:0,stagger:0,breaks:0,dealt:0,taken:0,retreatMs:0,idleMs:0}
 let stamina=0,frames=0,decisions=0,delay=0,cues=0
 for(let run=0;run<runs;run++){
  let seed=2747+run
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const arena=new Encounter(trainingDefaults,()=>{},random)
  const m=arena.enemies
  m.dummy=false
  const e=m.spawn({species:'Goblin',profile:'Warrior',level:1,rank:'Normal',kit:'sword',tier},scenario==='ranged'?240:42)
  const damage=m.damage.bind(m)
  m.damage=(target,attack,weapon,origin)=>{
   const before=target.hp
   target.brain.outcome=''
   damage(target,attack,weapon,origin)
   totals.taken+=before-target.hp
   if(target.brain.outcome==='Dodge')totals.dodged++
   if(target.brain.outcome==='Block')totals.blocked++
   if(target.brain.outcome==='Perfect Block')totals.perfected++
  }
  let cue=''
  for(let t=0;t<duration&&arena.vitals.health&&e.alive;t+=step){
   const heavy=scenario==='heavy',period=heavy?1420:980,wind=heavy?680:260
   const phase=t%period,id=1+Math.floor(t/period)
   const p={x:scenario==='moving'?Math.sin(t/540)*120:0,y:0,guard:scenario==='guard'&&t%1200<900?'shield':'none',height:88,rollMs:-1,facing:1}
   const hp=arena.vitals.health,prior=e.state,st=e.stamina
   if((heavy||scenario==='light')&&phase<wind+360){
    p.swing={id,heavy,impact:Math.max(0,wind-phase),reach:heavy?60:42,recovery:phase>wind}
    if(phase===wind&&e.x>=0&&e.x<=p.swing.reach+e.radius)
     m.damage(e,{owner:'player',id,raw:heavy?14:7,hit:new Set(),type:'physical'},heavy?'melee_2h':'melee_1h',0)
   }
   if(scenario==='ranged'&&t%1000===0){arena.begin();arena.release('wand',{x:0,y:-30},1)}
   arena.step(step,p,960,-540)
   if(e.brain.threat&&cue!==e.brain.threat.id){cue=e.brain.threat.id;delay+=e.brain.delay;cues++}
   if(e.state!==prior){
    if(e.state==='Dodge')totals.dodge++
    if(e.state==='Block')totals.block++
    if(e.state==='Perfect Block')totals.perfect++
    if(e.state==='Stagger')totals.stagger++
    if(e.state==='Guard Break')totals.breaks++
   }
   if(st>0&&!e.stamina&&e.alive)totals.exhausted++
   if(e.state==='Retreat')totals.retreatMs+=step
   if(e.action==='idle')totals.idleMs+=step
   if(hp>arena.vitals.health){totals.hits++;totals.dealt+=hp-arena.vitals.health}
   stamina+=e.stamina;frames++
  }
  totals.attempts+=e.cycle;decisions+=e.brain.decisions
 }
 rows.push({tier,scenario,runs,...totals,meanStamina:round(stamina/frames),hz:round(decisions*1000/frames/step),delayMs:cues?round(delay/cues):'',observations:cues})
}
console.log(Object.keys(rows[0]).join(','))
for(const row of rows)console.log(Object.values(row).join(','))

