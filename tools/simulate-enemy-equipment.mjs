import {generateEnemyEquipment,equipmentRandom} from '../src/pixi/enemyEquipment.ts'
import {classes,ranks,kits} from '../src/pixi/enemyStats.ts'
const count=Number(process.argv[2]??10000)
const next=equipmentRandom(20261224)
for(const rank of ranks){
 const result={rank,count,worn:0,COMMON:0,UNCOMMON:0,RARE:0,LEGENDARY:0,SET:0,durability:0,matching:[0,0,0,0,0,0],complete:0}
 for(let i=0;i<count;i++){
  const species=i%2?'Goblin':'Orc',profile=classes[Math.floor(next()*classes.length)], level=1+Math.floor(next()*40),tier=1+i%5
  const generated=generateEnemyEquipment({species,profile,level,rank,tier,kit:kits(species,profile)[0]},String(i),Math.floor(next()*4294967296))
  if(!generated)throw Error(JSON.stringify({species,profile,level,rank,tier,i}))
  const {inv}=generated
  const sets={}
  for(const item of inv.items){
   result.worn++;result[item.rarity]++;result.durability+=item.durability/item.maxDurability*100
   if(item.set)(sets[item.set.id]??=[]).push(item)
  }
  for(const group of Object.values(sets))if(group.length===group[0].set.size)result.complete++
  const largest=Math.max(0,...Object.values(sets).map(set=>set.length))
  for(let k=2;k<=5;k++)if(largest>=k)result.matching[k]++
 }
 result.durability/=result.worn
 console.log(JSON.stringify(result))
}
