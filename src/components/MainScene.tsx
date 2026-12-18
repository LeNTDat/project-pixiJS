import { ResourceBar } from './Settings/CombatSettings'
'use client'

import { useEffect, useRef, useState } from 'react'
import { freeHand, weapons, type Equipment, type Weapon } from '../pixi/combat'
import { mountCharacter } from '../pixi/character'
import DisplaySettings from './Settings/DisplaySettings'
import './MainScene.css'

export default function MainScene() {
  const host = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  const [locked, setLocked] = useState(false)
  const [kit, setKit] = useState<Equipment>({ enabled: true, main: 'melee_1h', off: 'none', motion: 'slash' })
  const current = useRef(kit)
  function equip(next: Equipment) {
    current.current = next
    setKit(next)
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    mountCharacter(host.current!, signal, () => current.current, setLocked).catch(error => {
      if (signal.aborted) return
      controller.abort()
      console.error(error)
      setFailed(true)
    })
    return () => controller.abort()
  }, [])

  return (
    <main className="character-scene">
      <DisplaySettings kit={kit} />
      <ResourceBar />
      <div ref={host} className="character-stage" aria-label="Playable character" />
      <fieldset className="equipment" disabled={locked} aria-label="Equipment">
        <label>Main hand
          <select value={kit.enabled ? kit.main : ''} onChange={event => {
            const main = event.target.value as Weapon | ''
            equip({ ...kit, enabled: !!main, main: main || kit.main,
              off: main && freeHand(main) ? kit.off : 'none' })
            event.target.blur()
          }}>
            <option value="">Unarmed</option>
            {Object.entries(weapons).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        {kit.enabled && kit.main === 'melee_1h' && <label>Attack
          <select value={kit.motion} onChange={event => {
            equip({ ...kit, motion: event.target.value as Equipment['motion'] })
            event.target.blur()
          }}>
            <option value="slash">Slash</option><option value="smash">Smash</option><option value="swing">Swing</option>
          </select>
        </label>}
        {kit.enabled && kit.main === 'melee_2h' && <label>Heavy attack
          <select value={kit.heavy ?? 'heavy'} onChange={event=>{
            equip({ ...kit, heavy:event.target.value as Equipment['heavy'] })
            event.target.blur()
          }}>
            <option value="heavy">Slash</option><option value="heavy_smash">Smash</option>
          </select>
        </label>}
        {kit.enabled && <label>Off hand
          <select disabled={!freeHand(kit.main)} value={kit.off} onChange={event => {
            equip({ ...kit, off: event.target.value as Equipment['off'] })
            event.target.blur()
          }}>
            <option value="none">{freeHand(kit.main) ? 'Empty' : 'Reserved'}</option>
            <option value="shield">Shield</option><option value="spellbook">Spellbook</option>
          </select>
        </label>}
      </fieldset>
      {failed ? <p role="alert">Could not load the character. Reload to retry.</p> : (
        <div className="character-controls">
          <span><kbd>A</kbd><kbd>D</kbd> or <kbd>←</kbd><kbd>→</kbd> Walk</span>
          <span><kbd>Shift</kbd> + move to run</span>
          <span><kbd>Space</kbd> Jump</span>
          <span><kbd>F</kbd> Roll</span>
          {kit.enabled && <span><kbd>LMB</kbd>{kit.main === 'bow' ? 'Hold to aim, release to fire' : 'Attack'}</span>}
          {kit.enabled && freeHand(kit.main) && kit.off !== 'none' && <span><kbd>RMB</kbd> Hold to block</span>}
        </div>
      )}
    </main>
  )
}
