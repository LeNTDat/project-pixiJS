import test from 'node:test'
import assert from 'node:assert/strict'
import {Encounter,trainingDefaults} from '../src/pixi/encounter.ts'

const strike=id=>({owner:'player',id,hit:new Set(),raw:2,type:'physical',criticalChance:100,channels:{fire:3,water:2},buildup:500})

test('one caption per resolved critical hit includes fresh statuses and preserves the log',()=>{
 const log=[],events=[]
 const arena=new Encounter(trainingDefaults,row=>log.push(row),()=>.5)
 arena.onFeedback=(...args)=>events.push(args)
 for(let i=0;i<2;i++)arena.contact(strike(i),'dummy')
 assert.equal(events.length,2)
 assert.match(events[0][1],/CRITICAL/)
 assert.match(events[0][1],/BURN/)
 assert.match(events[0][1],/WET/)
 assert.equal(events[1][1],'CRITICAL')
 assert(log.some(row=>row.message==='BURN'))
})

test('simultaneous targets and separate projectile hits retain independent captions',()=>{
 const m=new Encounter(trainingDefaults,()=>{},()=>.5).enemies
 const events=[]
 m.onFeedback=(...args)=>events.push(args)
 const targets=[100,150].map(x=>m.spawn({species:'Slime',profile:'Green',level:10,rank:'Normal',kit:'natural'},x,true))
 for(const e of targets){
  m.damage(e,strike(0),'melee_1h',0)
  for(let i=1;i<4;i++)m.damage(e,{...strike(i),vx:120,secondary:'Multishot'},'bow',0)
  const hits=events.filter(row=>row[0]===e)
  assert.equal(hits.length,4)
  assert.match(hits[0][1],/BURN/)
  assert(hits.slice(1).every(row=>row[1]==='CRITICAL'))
 }
})
