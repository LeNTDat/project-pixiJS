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
  const kit=equipment(inv)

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
