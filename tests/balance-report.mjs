import { profiles, weighted } from '../src/pixi/arsenal.ts'
import { attributes,derive,power } from '../src/pixi/rules.ts'
import { combos } from '../src/pixi/balance.ts'
console.log('# Weapon balance at 10 in every attribute\n')
console.log('No off-hand. Each valid swing reaches the target. Physical shots have 85% accuracy. Crit adds expected damage per sequence before defense. Effective damage uses 20 defense and rounds each hit as in combat. DPS includes recovery or reload. MP efficiency uses effective damage. Push lists base and attribute-adjusted power before resistance and hit multipliers.\n')
console.log('|Weapon|Raw hit|Hit factors|Expected combo|DPS|Crit adds|Effective combo|Effective DPS|Damage/MP|Push|Weight|')
console.log('|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|')
for(const [id,w] of Object.entries(profiles)){
 const stats=derive(attributes,undefined,w)
 const raw=w.base+weighted(id,attributes)
 const factors=combos[id]?.steps.map(h=>h.damage)??[1]
 const accuracy=w.speed&&!w.cost?stats.rangedAccuracy/100:1
 const p=stats.criticalChance/100,k=stats.criticalDamage/100
 const normal=accuracy*raw*factors.reduce((a,b)=>a+b,0)
 const extra=normal*p*(k-1),expected=normal+extra
 const effective=accuracy*factors.reduce((a,f)=>a+(1-p)*Math.round(raw*f/1.2)+p*Math.round(raw*f*k/1.2),0)
 const sec=w.duration/1000
 console.log('|'+[w.name,raw,factors.join(' / '),expected,expected/sec,extra,effective,effective/sec,w.cost?effective/w.cost:'-',w.push+' / '+power(id,attributes),w.weight].map(n=>typeof n==='number'?+n.toFixed(2):n).join('|')+'|')
}
