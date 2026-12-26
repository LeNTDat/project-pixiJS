import {correctEnemyLoad,equipmentRandom,generateEnemyEquipment,generateEnemyReserve} from '../src/pixi/enemyEquipment.ts'
import {classes,kits,ranks} from '../src/pixi/enemyStats.ts'

const rng=equipmentRandom(20261224)
const perRank=Number(process.argv[2]??100000)
const groups={species:{},profile:{},level:{},rank:{},tier:{}}
let total=0
const results={total:0,withReserve:0,before:0,recognized:0,after:0,changed:0,attempts:0,attemptDistribution:[0,0,0,0]}
for(const rank of ranks)for(let i=0;i<perRank;i++){
 const species=i%2?'Goblin':'Orc',profile=classes[Math.floor(rng()*classes.length)]
 const level=1+Math.floor(rng()*40),tier=1+Math.floor(i/2)%5
 const config={species,profile,level,rank,tier,kit:kits(species,profile)[0]}
 const seed=Math.floor(rng()*4294967296)
 const primary=generateEnemyEquipment(config,'primary'+total,seed)
 const reserve=generateEnemyReserve(config,'reserve'+total,primary)
 const w=correctEnemyLoad(config,primary,reserve)
 if(w.attempts>3||w.after>w.before||!w.recognized&&w.attempts)throw Error('Invalid correction '+JSON.stringify(config))
 const add=row=>{
  row.total++;row.withReserve+=Number(!!reserve);row.before+=Number(w.before>1)
  row.recognized+=Number(w.recognized);row.after+=Number(w.after>1)
  row.changed+=Number(w.replacements.length>0);row.attempts+=w.attempts;row.attemptDistribution[w.attempts]++
 }
 add(results)
 for(const [axis,table] of Object.entries(groups)){
  const label=config[axis]
  add(table[label]??={total:0,withReserve:0,before:0,recognized:0,after:0,changed:0,attempts:0,attemptDistribution:[0,0,0,0]})
 }
 total++
}
console.log(JSON.stringify({results,groups},null,2))
