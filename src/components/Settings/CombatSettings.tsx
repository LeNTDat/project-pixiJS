import {resourceText} from '../resourceDisplay'
import {MeterView} from '../Glyph'
import {elements,type Affinity} from '../../pixi/elements'
import {config,statuses,type Status} from '../../pixi/status'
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

export default function CombatSettings({ kit }: { kit: Equipment }) {
  const cfg=store(s=>s.training)
  const update=store(s=>s.setTraining)
  const flags=store(s=>s.debug)
  const log=store(s=>s.log)
  const inv=store(s=>s.inventory)
  const stats=derive(cfg.player,undefined,bonuses(inv))
  const load=weights(inv,stats)
  const target=derive(cfg.dummy)
  const dummyMax=dummyStats(cfg).maxHealth
  const dummyHP=store(s=>resourceText(s.vitals.dummyHealth,dummyMax))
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
        <span>Armor</span><b>{stats.physicalDefense}</b>
        <span>Melee bonus</span><b>+{stats.meleeDamageBonus}</b>
        <span>Ranged bonus</span><b>+{+stats.rangedDamageBonus.toFixed(1)}</b>
        <span>Magic bonus</span><b>+{stats.magicalDamageBonus}</b>
        <span>Accuracy</span><b>{stats.rangedAccuracy}%</b>
        <span>Movement Speed Modifier</span><b>{stats.movementMultiplier.toFixed(2)}×</b>
        <span>Dodge Duration</span><b>{stats.dodgeInvulnerabilityMs/1000} s</b>
        <span>Weight / Max Carry Weight</span><b>{load.total} / {stats.carryWeight}</b>
        <span>Equipped / bag</span><b>{load.equipped} / {load.bag}</b>
        <span>Knockback / resistance</span><b>{equippedPower(kit,cfg.player)} / {stats.knockbackResistance}</b>
      </div>
      <button onClick={resetResources}>Reset resources</button>
    </div></details>
    <details><summary>Practice encounter</summary><div className="equipment">
      <button type="button" onClick={event=>{
        const manager=store.getState().enemies
        if(!manager||manager.list.length)return
        const x=manager.playerX+(manager.playerX>=0?-150:150)
        manager.spawn({species:'Slime',profile:'Green',level:1,rank:'Normal',kit:'natural'},x)
        const menu=event.currentTarget.closest('details.display-settings')
        if(menu instanceof HTMLDetailsElement)menu.open=false
        window.dispatchEvent(new Event('game-panel'))
      }}>Spar with Green Slime</button>
      <button type="button" onClick={()=>{store.setState({autoSpawn:false});store.getState().enemies?.clear()}}>End encounter</button>
    </div></details>
    <details><summary>Training dummy</summary><div className="equipment">
      <strong>Dummy HP {dummyHP}</strong>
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
      <Field label="Armor" value={cfg.physical} hint={target.physicalDefense} max={99999} save={physical=>update({physical})}/>

      <button onClick={()=>update({hp:null,physical:null})}>Use derived stats</button>
      <button onClick={()=>{update({position:110});store.setState(s=>({resetDummy:s.resetDummy+1}))}}>Reset dummy HP and position</button>
    </div></details>
    <ElementLab/>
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


function ElementLab(){
  const [side,select]=useState<'player'|'dummy'>('dummy')
  const [key,choose]=useState<Status>('poison')
  const meters=store(s=>s.meters[side])
  const profiles=store(s=>s.training.profiles)
  const p=profiles[side]
  function save(change:Partial<typeof p>){
    store.getState().setTraining({profiles:{...profiles,[side]:{...p,...change}}})
  }
  return <details><summary>Elements & effects</summary><div className="equipment">
    <label>Actor<select value={side} onChange={e=>select(e.target.value as typeof side)}><option>dummy</option><option>player</option></select></label>
    <label>Affinity<select value={p.affinity} onChange={e=>save({affinity:e.target.value as Affinity})}>
      {['neutral',...elements].map(v=><option key={v}>{v}</option>)}</select></label>
    {elements.map(v=><Field key={side+v} label={v+' RES %'} min={-50} max={80} value={p.res[v]} save={n=>save({res:{...p.res,[v]:n}})}/>)}
    <strong>Added outgoing damage</strong>
    {(['physical',...elements] as const).map(v=><Field key={side+v+'atk'} label={v} value={p.extra[v]??0} save={n=>save({extra:{...p.extra,[v]:n}})}/>)}
    <label>Status<select value={key} onChange={e=>choose(e.target.value as Status)}>
      {statuses.map(v=><option key={v} value={v}>{config[v].name}</option>)}</select></label>
    {(['build','activate','clear'] as const).map(action=><button key={action} onClick={()=>store.setState({command:{side,key,action}})}>{action==='clear'?'Clear all':action}</button>)}
    {meters.map(m=><MeterView meter={m} key={m.key}/>)}
  </div></details>
}
