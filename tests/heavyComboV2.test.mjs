import test from 'node:test'
import assert from 'node:assert/strict'
import {clips,createCombat} from '../src/pixi/combat.ts'
import {combos} from '../src/pixi/balance.ts'

const expected={
 melee_2h:{ms:[950,800,1200],ground:[1,3],leap:[3]},
 great_axe:{ms:[940,990,1150],ground:[1,2,3],leap:[]}
}
function socket(p){return [p.main,p.off,p.angle,p.depth]}
for(const [main,plan] of Object.entries(expected)){
 test(main+' connects shared grips, runs independent actions and returns without a hit window',()=>{
  const events=[],kit={main}
  const c=createCombat(e=>events.push(e),undefined,undefined,undefined,()=>0)
  const steps=combos[main].steps
  for(const [i,step] of steps.entries()){
   c.press(kit)
   assert.equal(c.boundaries.at(-1),plan.ms[i])
   c.advance(plan.ms[i]-1)
   assert(c.clip)
   c.advance(1)
   assert.equal(c.clip,null)
   const exit=clips[step.clip].frames.at(-1)
   if(steps[i+1])assert.deepEqual(socket(exit),socket(clips[steps[i+1].clip].frames[0]))
   if(step.returnClip)assert.deepEqual(socket(exit),socket(clips[step.returnClip].frames[0]))
  }
  for(const [type,want] of [['ground_impact',plan.ground],['hop',plan.leap],['hit_start',[1,2,3]]])
   assert.deepEqual(events.filter(e=>e.type===type).map(e=>e.comboStep),want)
  for(let count=1;count<=3;count++){
   c.reset();events.length=0
   for(let i=0;i<count;i++){c.press(kit);c.advance(4000)}
   c.settle()
   const step=steps[count-1]
   assert.equal(c.clip,step.returnClip??null)
   if(c.clip){
    assert(c.returning);assert(!c.canBuffer)
    c.press(kit)
    assert.equal(c.clip,step.returnClip)
    c.advance(c.boundaries.at(-1)-100);assert(c.canBuffer)
    c.advance(100)
    assert.equal(events.filter(e=>e.type==='hit_start').length,count)
    assert.equal(events.at(-1).type,'return_end')
   }
   c.press(kit)
   assert.equal(events.at(-1).comboStep,1)
  }
 })
}

test('hammer mandatory ground recovery blocks dodge and axe chop waits to land',()=>{
 let dodge=false,grounded=true
 const events=[]
 const c=createCombat(e=>events.push(e),undefined,()=>dodge,()=>grounded,()=>0)
 c.press({main:'great_hammer'});c.advance(950)
 c.press({main:'great_hammer'})
 c.advance(850)
 dodge=true;c.advance(40);assert.equal(c.clip,'mc_gh_slam')
 c.advance(3000);assert.equal(c.clip,null)
 c.reset();dodge=false;events.length=0
 for(let i=0;i<2;i++){c.press({main:'great_axe'});c.advance(2000)}
 events.length=0
 grounded=false;c.press({main:'great_axe'});c.advance(3000)
 assert.equal(events.filter(e=>e.type==='ground_impact').length,0)
 assert.equal(events.filter(e=>e.type==='hop').length,0)
 grounded=true;c.advance(1)
 assert.equal(events.filter(e=>e.type==='ground_impact').length,1)
})

