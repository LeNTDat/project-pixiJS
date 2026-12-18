import test from 'node:test'
import assert from 'node:assert/strict'
import { createCombat } from '../src/pixi/combat.ts'
import { gameplayDefaults } from '../src/pixi/balance.ts'

for (const [main, clips, duration, speed] of [
  ['melee_1h',['sword_cut','sword_return','sword_finish'],1100,'oneHanded'],
  ['melee_2h',['great_sweep','great_finish'],1600,'heavy'],
]) {
  test(main+' processes skipped windows once and ignores extra presses',()=>{
    const events=[]
    const combat=createCombat(e=>events.push(e))
    combat.press({main})
    combat.advance(100)
    combat.press({main})
    combat.release()
    combat.advance(duration-101)
    assert.equal(combat.clip,clips.at(-1))
    combat.advance(1)
    assert.equal(combat.clip,null)
    for(const type of ['combo_step','hit_start','hit_end'])
      assert.deepEqual(events.filter(e=>e.type===type).map(e=>e.clip),clips)
    assert.deepEqual([...new Set(events.map(e=>e.comboId))],[1])
    combat.press({main},{...gameplayDefaults,[speed]:gameplayDefaults[speed]*2})
    assert.equal(events.at(-1).comboId,2)
    combat.advance(duration*2-1)
    assert.ok(combat.combo)
    combat.advance(1)
    assert.equal(combat.clip,null)
  })
  test(main+' cancels at the first defensive window and clears future events',()=>{
    const events=[]
    const combat=createCombat(e=>events.push(e.type),undefined,()=>true)
    combat.press({main})
    combat.advance(duration)
    combat.advance(duration)
    assert.deepEqual(events,['combo_step','hit_start','hit_end','attack_end'])
    combat.press({main})
    combat.cancel()
    combat.advance(duration)
    assert.equal(events.at(-1),'attack_end')
    assert.equal(events.filter(e=>e==='hit_start').length,1)
  })
}
