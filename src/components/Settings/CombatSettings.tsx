import { weights, bonuses } from '../../pixi/inventory'
import { equippedPower } from '../../pixi/rules'
import { useState } from 'react'
import { derive, type Attributes } from '../../pixi/rules'
import { dummyStats } from '../../pixi/encounter'
import { useStoreData as store } from '../../stores/storeData'
import type { Equipment } from '../../pixi/combat'

const names = { CON:'Constitution', STR:'Strength', AGI:'Agility', DEX:'Dexterity', INT:'Intelligence' }
function Field({ label, value, min = 0, max = 999, save, hint }: {
  label: string, value: number | null, min?: number, max?: number,
  save: (n: number) => void, hint?: number
}) {
  const [draft,setDraft] = useState<string>()
  return <label>{label}
    <input type="number" min={min} max={max} value={draft ?? value ?? ''} placeholder={String(hint ?? '')}
      onChange={e=>setDraft(e.target.value)}
      onKeyDown={e=>{ if (e.key==='Enter') e.currentTarget.blur() }}
      onBlur={e=>{
        const n=e.currentTarget.valueAsNumber
        if (Number.isInteger(n) && n>=min && n<=max) save(n)
        setDraft(undefined)
      }} />
  </label>
}

export function resetResources() {
  store.setState(s=>({ reset:s.reset+1, log:[] }))
}

export function ResourceBar() {
  const v=store(s=>s.vitals)
  const config=store(s=>s.training)
  const stats=derive(config.player,undefined,bonuses(store(s=>s.inventory)))
  return <div className="resources">
    <span>HP <b>{v.health} / {stats.maxHealth}</b></span>
    <span>MP <b>{v.mana} / {stats.maxMana}</b></span>
    <span>Dummy <b>{v.dummyHealth} / {dummyStats(config).maxHealth}</b></span>
    {(!v.health || !v.dummyHealth) && <button onClick={resetResources}>
      {!v.health ? 'Defeated' : 'Dummy down'} · Reset
    </button>}
  </div>
}

export default function CombatSettings({ kit }: { kit: Equipment }) {
  const cfg=store(s=>s.training)
  const update=store(s=>s.setTraining)
  const flags=store(s=>s.debug)
  const log=store(s=>s.log)
  const inv=store(s=>s.inventory)
  const stats=derive(cfg.player,undefined,bonuses(inv))
  const load=weights(inv,stats)
  const target=derive(cfg.dummy)
  function fields(side: 'player'|'dummy') {
    return (Object.keys(names) as (keyof Attributes)[]).map(key=>
      <Field key={key} label={(side==='dummy'?'Dummy ':'')+names[key]} value={cfg[side][key]}
        save={n=>update({ [side]:{ ...cfg[side],[key]:n } })} />)
  }
  return <>
    <details><summary>Character attributes</summary><div className="equipment">
      {fields('player')}
      <small>Enter or leave a field to apply.</small>
      <div className="stats">
        <span>Physical / magic defense</span><b>{stats.physicalDefense} / {stats.magicalDefense}</b>
        <span>Melee bonus</span><b>+{stats.meleeDamageBonus}</b>
        <span>Ranged bonus</span><b>+{+stats.rangedDamageBonus.toFixed(1)}</b>
        <span>Magic bonus</span><b>+{stats.magicalDamageBonus}</b>
        <span>Accuracy</span><b>{stats.rangedAccuracy}%</b>
        <span>Movement</span><b>{stats.movementMultiplier.toFixed(2)}×</b>
        <span>Invulnerability</span><b>{stats.dodgeInvulnerabilityMs} ms</b>
        <span>Weight / capacity</span><b>{load.total} / {stats.carryWeight}</b>
        <span>Equipped / bag</span><b>{load.equipped} / {load.bag}</b>
        <span>Knockback / resistance</span><b>{equippedPower(kit,cfg.player)} / {stats.knockbackResistance}</b>
      </div>
      <button onClick={resetResources}>Reset resources</button>
    </div></details>
    <details><summary>Training dummy</summary><div className="equipment">
      <label>Test attack<select value={cfg.mode} onChange={e=>{
        update({mode:e.target.value as typeof cfg.mode});e.target.blur()
      }}>
        <option value="passive">Passive</option><option value="bow">Arrow</option>
        <option value="crossbow">Bolt</option><option value="wand">Wand</option>
        <option value="staff">Staff</option>
      </select></label>
      <Field label="Interval (ms)" value={cfg.interval} min={500} max={99999} save={interval=>update({interval})}/>
      <Field label="Warning (ms)" value={cfg.warning} min={100} max={99999} save={warning=>update({warning})}/>
      <Field label="X from center" value={cfg.position} min={-1920} max={1920} save={position=>update({position})}/>
      {fields('dummy')}
      <strong>Overrides</strong>
      <Field label="Max HP" value={cfg.hp} hint={target.maxHealth} min={1} max={99999} save={hp=>update({hp})}/>
      <Field label="Physical defense" value={cfg.physical} hint={target.physicalDefense} max={99999} save={physical=>update({physical})}/>
      <Field label="Magic defense" value={cfg.magical} hint={target.magicalDefense} max={99999} save={magical=>update({magical})}/>
      <button onClick={()=>update({hp:null,physical:null,magical:null})}>Use derived stats</button>
      <button onClick={()=>{update({position:110});store.setState(s=>({resetDummy:s.resetDummy+1}))}}>Reset dummy HP and position</button>
    </div></details>
    <details><summary>Combat debug</summary><div className="equipment">
      {(['hits','bodies','projectiles','guard'] as const).map((key,i)=>
        <label key={key} className="pixel-toggle"><input type="checkbox" checked={flags[key]}
          onChange={e=>store.setState({debug:{...flags,[key]:e.target.checked}})}/>
          {['Melee hitboxes','Hurtboxes','Projectile hitboxes','Guard direction'][i]}</label>)}
      <button onClick={resetResources}>Reset resources and log</button>
      <strong>Recent contacts · {log.length} / 30</strong>
      <div className="combat-log">{log.map((entry,i)=>
        <div key={i}>#{entry.id} {entry.target} · {entry.message}</div>)}</div>
    </div></details>
  </>
}

