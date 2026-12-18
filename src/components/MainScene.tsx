import InventoryPanel from './Inventory'
import { useStoreData } from '../stores/storeData'
import { bagSize, equipment, instance, mainSlot, offSlot, transfer, fullMessage, catalog } from '../pixi/inventory'
import CharacterStatus from './CharacterStatus'
import { ResourceBar } from './Settings/CombatSettings'
'use client'

import { useEffect, useRef, useState } from 'react'
import { freeHand, weapons, type Equipment, type Weapon } from '../pixi/combat'
import { mountCharacter } from '../pixi/character'
import DisplaySettings from './Settings/DisplaySettings'
import './MainScene.css'

export default function MainScene() {
  const host = useRef<HTMLDivElement>(null)
  const [panel,setPanel] = useState<'KeyC'|'KeyI'|null>(null)
  useEffect(() => {
    function toggle(e: KeyboardEvent) {
      if (e.key==='Escape') setPanel(null)
      if ((e.code!=='KeyC' && e.code!=='KeyI') || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]')) return
      const code=e.code
      setPanel(open=>open===code?null:code)
    }
    window.addEventListener('keydown',toggle)
    return ()=>window.removeEventListener('keydown',toggle)
  },[])
  const [failed, setFailed] = useState(false)

  const [locked, setLocked] = useState(false)
  const inv=useStoreData(s=>s.inventory)
  const save=useStoreData(s=>s.setInventory)
  const kit=equipment(inv)
  const [notice,setNotice]=useState('')
  function choose(slot:number, id:string) {
    const index=id ? inv.positions.indexOf(id) : inv.positions.slice(0,bagSize).indexOf(null)
    const next=index<0 ? fullMessage : transfer(inv,id?index:slot,id?slot:index)
    if(typeof next==='string')return setNotice(next)
    setNotice('')
    save(next)
  }
  function choices(slot:number) {
    return inv.items.filter(item=>catalog[item.definition].slot===(slot===mainSlot?'Main hand':'Off-hand')).map(item=>
      <option key={item.id} value={item.id}>{slot===mainSlot?weapons[item.definition as Weapon]:catalog[item.definition].name}</option>)
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    mountCharacter(host.current!, signal, () => equipment(useStoreData.getState().inventory), setLocked).catch(error => {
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
      {panel==='KeyC' && <CharacterStatus close={()=>setPanel(null)} />}
      {panel==='KeyI' && <InventoryPanel locked={locked} close={()=>setPanel(null)} />}
      <div ref={host} className="character-stage" aria-label="Playable character" />
      {/* <fieldset className="equipment" disabled={locked} aria-label="Equipment">
        <label>Main hand
          <select value={instance(inv,mainSlot)?.id??''} onChange={event=>{
            choose(mainSlot,event.target.value)
            event.target.blur()
          }}>
            <option value="">Unarmed</option>
            {choices(mainSlot)}
          </select>
        </label>
        {kit.enabled && kit.main === 'melee_1h' && <label>Attack
          <select value={kit.motion} onChange={event => {
            save({ ...inv, motion: event.target.value as Equipment['motion'] })
            event.target.blur()
          }}>
            <option value="slash">Slash</option><option value="smash">Smash</option><option value="swing">Swing</option>
          </select>
        </label>}
        {kit.enabled && kit.main === 'melee_2h' && <label>Heavy attack
          <select value={kit.heavy ?? 'heavy'} onChange={event=>{
            save({ ...inv, heavy:event.target.value as Equipment['heavy'] })
            event.target.blur()
          }}>
            <option value="heavy">Slash</option><option value="heavy_smash">Smash</option>
          </select>
        </label>}
        <label>Off hand
          <select disabled={!freeHand(kit.main)} value={instance(inv,offSlot)?.id??''} onChange={event=>{
            choose(offSlot,event.target.value)
            event.target.blur()
          }}>
            <option value="">{freeHand(kit.main) ? 'Empty' : 'Reserved'}</option>
            {choices(offSlot)}
          </select>
        </label>
        {notice && <span role="alert">{notice}</span>}
      </fieldset> */}
      {failed ? <p role="alert">Could not load the character. Reload to retry.</p> : (
        <div className="character-controls">
          <span><kbd>A</kbd><kbd>D</kbd> or <kbd>←</kbd><kbd>→</kbd> Walk</span>
          <span><kbd>Shift</kbd> + move to run</span>
          <span><kbd>Space</kbd> Jump</span>
          <span><kbd>F</kbd> Roll</span>
          <span><kbd>I</kbd> Inventory</span>
          <span><kbd>C</kbd> Status</span>
          {kit.enabled && <span><kbd>LMB</kbd>{kit.main === 'bow' ? 'Hold to aim, release to fire' : 'Attack'}</span>}
          {freeHand(kit.main) && kit.off !== 'none' && <span><kbd>RMB</kbd> Hold to block</span>}
        </div>
      )}
    </main>
  )
}
