import {lab,enemyLab} from '../../stores/storeData'
import type { Equipment } from '../../pixi/combat'
import CombatSettings from './CombatSettings'
import { useState } from 'react'
import { actionMovement, gameplayDefaults, validGameplayValue, type Gameplay } from '../../pixi/balance'
import { useStoreData } from '../../stores/storeData'

const movement = {
  walk: 'Walk', run: 'Run', airWalk: 'Air walk', airRun: 'Air run',
}
const multipliers = {
  melee_1h: 'One-handed', melee_2h: 'Heavy', bow: 'Bow', crossbow: 'Crossbow',
  wand: 'Wand', staff: 'Staff', block: 'Block',
}
const stamina={
  stMax:'Max Stamina',stIdle:'Idle Regen',stWalk:'Walking Regen',stDelay:'Regen Delay',
  stRun:'Running / s',stRoll:'Roll',stLight:'Dagger, fist, cestus',stMelee:'One-handed',
  stHeavy:'Heavy',stPole:'Spear, polearm',stBow:'Bow',stCrossbow:'Crossbow',stThrow:'Throwing',stGuard:'Guard cost per damage prevented'
}
const combat = {
  oneHanded: 'One-handed', heavy: 'Heavy', greatSword:'Great Sword combo', wand_cast: 'Wand / 1H staff', staff_cast: 'Staff cast',
  bow_draw: 'Bow draw', bow_release: 'Bow release', crossbow_fire: 'Crossbow fire',
  crossbow_reload: 'Crossbow reload',
  timedBlockMs: 'Timed block window', timedCooldownMs: 'Timed block cooldown',
}

function NumericSetting({ id, label }: { id: keyof Gameplay, label: string }) {
  const value = useStoreData(s => s.gameplay[id])
  const update = useStoreData(s => s.setGameplay)
  const [draft, setDraft] = useState<string>()
  const timing=Object.hasOwn(combat,id)||id==='stDelay'
  const rate=id==='oneHanded'||id==='heavy'||id==='wand_cast'||id==='staff_cast'
  const shown=rate?1000/value:timing?value/1000:value
  const ratio = Object.hasOwn(actionMovement, id)
  return <label>{label}{rate?' · attacks/s':timing?' (s)':''}
    <input aria-label={ratio ? label + ' movement speed modifier' : label} type="number" min={timing || ratio || id.startsWith('st') || id==='facingZone' ? 0 : 1} max={ratio ? 1 : id==='shieldArc' ? 180 : undefined} step={timing||id.startsWith('st')?'any':ratio ? 0.01 : 1} value={draft ?? +shown.toFixed(3)}
      onChange={event => {
        const input = event.currentTarget
        setDraft(input.value)
        const n=input.valueAsNumber
        const number=rate?Math.round(1000/n):timing?Math.round(n*1000):n
        if (validGameplayValue(id, number)) update({ [id]: number })
      }}
      onKeyDown={event => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onBlur={() => setDraft(undefined)} />
  </label>
}

export default function GameplaySettings({ kit }: { kit: Equipment }) {
  const update = useStoreData(s => s.setGameplay)
  function fields(labels: typeof stamina | typeof movement | typeof combat | typeof multipliers) {
    return Object.entries(labels).map(([key, label]) => (
      <NumericSetting key={key} id={key as keyof Gameplay} label={label} />
    ))
  }
  return <details className="gameplay-settings">
    <summary>Gameplay Settings</summary>
    {import.meta.env.DEV&&(lab?
      <button type="button" onClick={e=>{
        const menu=e.currentTarget.closest('details.display-settings')
        if(menu instanceof HTMLDetailsElement)menu.open=false
        window.dispatchEvent(new Event('open-equipment-library'))
      }}>Developer Item Library</button>:
      <a href="/dashboard?equipment-lab#library" style={{color:'#92e1ce'}}>Developer Item Library</a>)}
    {import.meta.env.DEV&&(enemyLab?<button type="button" onClick={e=>{
      const menu=e.currentTarget.closest('details.display-settings')
      if(menu instanceof HTMLDetailsElement)menu.open=false
      window.dispatchEvent(new Event('open-enemy-library'))
    }}>Developer Enemy Library</button>:<a href="/dashboard?enemy-lab" style={{color:'#92e1ce'}}>Developer Enemy Library</a>)}
    <CombatSettings kit={kit} />
    <details><summary>Stamina</summary><div className="equipment">{fields(stamina)}</div></details>
    <div className="equipment">
      <strong>Aiming</strong>
      <NumericSetting id="facingZone" label="Facing tolerance" />
      <NumericSetting id="shieldArc" label="Shield arc (degrees)" />
      <strong>Movement Speed</strong>
      {fields(movement)}
      <strong>Movement Speed Modifiers</strong>
      <small>0 stops movement, 1 keeps full speed.</small>
      {fields(multipliers)}
      <strong>Attack Speed & Timing</strong>
      <small>Changes apply to the next action. Melee durations scale the entire combo, including recovery.</small>
      {fields(combat)}
      <button type="button" onClick={event => {
        update(gameplayDefaults)
        event.currentTarget.blur()
      }}>Reset Defaults</button>
    </div>
  </details>
}
