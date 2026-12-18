import { addItem,catalog } from '../../pixi/inventory'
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
const combat = {
  oneHanded: 'One-handed', heavy: 'Heavy', wand_cast: 'Wand / 1H staff reference', staff_cast: 'Staff cast',
  bow_draw: 'Bow draw', bow_release: 'Bow release', crossbow_fire: 'Crossbow fire',
  crossbow_reload: 'Crossbow reload',
  timedBlockMs: 'Timed block window', timedCooldownMs: 'Timed block cooldown',
}

function NumericSetting({ id, label }: { id: keyof Gameplay, label: string }) {
  const value = useStoreData(s => s.gameplay[id])
  const update = useStoreData(s => s.setGameplay)
  const [draft, setDraft] = useState<string>()
  const ratio = Object.hasOwn(actionMovement, id)
  return <label>{label}
    <input aria-label={ratio ? label + ' movement multiplier' : label} type="number" min={ratio || id==='facingZone' ? 0 : 1} max={ratio ? 1 : id==='shieldArc' ? 180 : undefined} step={ratio ? 0.01 : 1} value={draft ?? value}
      onChange={event => {
        const input = event.currentTarget
        setDraft(input.value)
        const number = input.valueAsNumber
        if (validGameplayValue(id, number)) update({ [id]: number })
      }}
      onKeyDown={event => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onBlur={() => setDraft(undefined)} />
  </label>
}

function ItemLibrary(){
  const [message,setMessage]=useState('')
  function add(id:string){
    const {inventory,setInventory}=useStoreData.getState()
    const result=addItem(inventory,id)
    if(typeof result==='string')return setMessage(result)
    setInventory(result)
    setMessage(catalog[id].name+' added to backpack')
  }
  const entries=Object.entries(catalog)
  return <details className="item-library">
    <summary>Developer Item Library</summary>
    <small>Click to add to the backpack. Equip with I.</small>
    {[...new Set(entries.map(([,item])=>item.group))].map(group=>
      <div key={group}><strong>{group}</strong>
        {entries.filter(([,item])=>item.group===group).map(([id,item])=>
          <button type="button" key={id} onClick={()=>add(id)}>{item.name}</button>)}
      </div>)}
    <output>{message}</output>
  </details>
}

export default function GameplaySettings({ kit }: { kit: Equipment }) {
  const update = useStoreData(s => s.setGameplay)
  function fields(labels: typeof movement | typeof combat | typeof multipliers) {
    return Object.entries(labels).map(([key, label]) => (
      <NumericSetting key={key} id={key as keyof Gameplay} label={label} />
    ))
  }
  return <details className="gameplay-settings">
    <summary>Gameplay Settings</summary>
    <ItemLibrary />
    <CombatSettings kit={kit} />
    <div className="equipment">
      <strong>Aiming</strong>
      <NumericSetting id="facingZone" label="Facing dead zone (px)" />
      <NumericSetting id="shieldArc" label="Shield arc (degrees)" />
      <strong>Movement (px/s)</strong>
      {fields(movement)}
      <strong>Movement multipliers</strong>
      <small>0 stops movement, 1 keeps full speed.</small>
      {fields(multipliers)}
      <strong>Combat (ms)</strong>
      <small>Changes apply to the next action. Melee durations scale the entire combo, including recovery.</small>
      {fields(combat)}
      <button type="button" onClick={event => {
        update(gameplayDefaults)
        event.currentTarget.blur()
      }}>Reset Defaults</button>
    </div>
  </details>
}
