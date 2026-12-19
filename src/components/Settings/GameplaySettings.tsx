import {materials,type Material,type Grade,type Rarity} from '../../pixi/equipmentData'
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
const stamina={
  stMax:'Max Stamina',stIdle:'Idle Regen',stWalk:'Walking Regen',stDelay:'Regen Delay',
  stRun:'Running / s',stRoll:'Roll',stLight:'Dagger, fist, cestus',stMelee:'One-handed',
  stHeavy:'Heavy',stPole:'Spear, polearm',stBow:'Bow',stCrossbow:'Crossbow',stThrow:'Throwing',stGuard:'Guard cost per damage prevented'
}
const combat = {
  oneHanded: 'One-handed', heavy: 'Heavy', wand_cast: 'Wand / 1H staff', staff_cast: 'Staff cast',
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

function ItemLibrary(){
  const [rarity,setRarity]=useState<Rarity>('COMMON')
  const [material,setMaterial]=useState<Material>('Iron')
  const [grade,setGrade]=useState<Grade>('C')
  const [message,setMessage]=useState('')
  function add(id:string){
    const {inventory,setInventory}=useStoreData.getState()
    const result=addItem(inventory,id,{rarity,material,grade})
    if(typeof result==='string')return setMessage(result)
    setInventory(result)
    setMessage(catalog[id].name+' added to backpack')
  }
  const entries=Object.entries(catalog)
  return <details className="item-library">
    <summary>Developer Item Library</summary>
    <div>
        <select aria-label="Item rarity" value={rarity} onChange={e=>setRarity(e.target.value as Rarity)}>
          {['COMMON','UNCOMMON','RARE','LEGENDARY'].map(r=><option key={r}>{r}</option>)}
        </select>
        <select aria-label="Item material" value={material} onChange={e=>{
          const m=e.target.value as Material
          setMaterial(m);setGrade(materials[m].grades.at(-1)!)
        }}>
          {Object.keys(materials).map(m=><option key={m}>{m}</option>)}
        </select>
        <select aria-label="Item grade" value={grade} onChange={e=>setGrade(e.target.value as Grade)}>
          {materials[material].grades.map(g=><option key={g}>{g}</option>)}
        </select>
        Lv. {materials[material].min}
      </div>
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
  function fields(labels: typeof stamina | typeof movement | typeof combat | typeof multipliers) {
    return Object.entries(labels).map(([key, label]) => (
      <NumericSetting key={key} id={key as keyof Gameplay} label={label} />
    ))
  }
  return <details className="gameplay-settings">
    <summary>Gameplay Settings</summary>
    <ItemLibrary />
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
