import {lazy,Suspense} from 'react'
import {arenaTools} from '../pixi/arenaMode'
import {PowerHUD} from './Relics'
import worldMap from '../assets/world-map.png'
import { profiles } from '../pixi/arsenal'
import InventoryPanel from './Inventory'
import { useStoreData } from '../stores/storeData'
import { equipment } from '../pixi/inventory'
import CharacterStatus from './CharacterStatus'
import { PlayerHUD, PlayerResources } from './PlayerHUD'
'use client'

import { useEffect, useRef, useState } from 'react'
import { freeHand } from '../pixi/combat'
import { mountCharacter } from '../pixi/character'
import DisplaySettings from './Settings/DisplaySettings'
import './MainScene.css'

const Enemies=arenaTools?lazy(()=>import('./EnemyLibrary')):null
const Lab=arenaTools?lazy(()=>import('./EquipmentLab')):null
const Setup=arenaTools?lazy(()=>import('./ArenaSetup')):null
export default function MainScene() {
  const host = useRef<HTMLDivElement>(null)
  const [panel,setPanel] = useState<'KeyC'|'KeyI'|'KeyM'|null>(null)
  useEffect(() => {
    function toggle(e: KeyboardEvent) {
      if (e.key==='Escape') setPanel(null)
      if ((e.code!=='KeyM' && e.code!=='KeyC' && e.code!=='KeyI') || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]')) return
      window.dispatchEvent(new Event('game-panel'))
      const code=e.code
      setPanel(open=>open===code?null:open==='KeyM'?open:code)
    }
    function restrict(e:KeyboardEvent){
      const scene=host.current?.parentElement
      if(!scene||!(e.target===document.body||e.target instanceof Node&&scene.contains(e.target)))return
      if(e.key==='F12'||e.ctrlKey&&(e.shiftKey?['KeyI','KeyJ','KeyC'].includes(e.code):e.code==='KeyU'))e.preventDefault()
    }
    if(import.meta.env.PROD)window.addEventListener('keydown',restrict)
    window.addEventListener('keydown',toggle)
    return ()=>{window.removeEventListener('keydown',toggle);window.removeEventListener('keydown',restrict)}
  },[])
  const [failed, setFailed] = useState(false)

  const [locked, setLocked] = useState(false)
  const autoSpawn=useStoreData(s=>s.autoSpawn)
  const ready=useStoreData(s=>!!s.enemies)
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
    <main className="character-scene" onContextMenu={import.meta.env.PROD?e=>e.preventDefault():undefined}>
      {!arenaTools&&<button type="button" className="auto-spawn" disabled={!ready}
        aria-pressed={autoSpawn} title="Random Slime or Goblin every 5 seconds (max 3)"
        onClick={event=>{
          useStoreData.setState({autoSpawn:!autoSpawn})
          event.currentTarget.blur()
        }}>Auto Spawn: {autoSpawn?'ON':'OFF'}</button>}
      <DisplaySettings kit={kit} />
      {Enemies&&<Suspense><Enemies/></Suspense>}
      <PlayerHUD />
      <section className="hud-stack">
        <div className="hud-player"><PlayerResources /><PowerHUD /></div>
        {Setup&&<Suspense><Setup/></Suspense>}
      </section>
      {Lab&&<Suspense><Lab locked={locked}/></Suspense>}
      {panel==='KeyM'&&<div className="world-atlas" role="dialog" aria-label="World Map" onContextMenu={e=>e.preventDefault()}>
        <img src={worldMap} alt="World Map" draggable={false}/>
      </div>}
      {panel==='KeyC' && <CharacterStatus close={()=>setPanel(null)} />}
      {panel==='KeyI' && <InventoryPanel locked={locked} close={()=>setPanel(null)} />}
      <div ref={host} className="character-stage" aria-label="Playable character" />
      {failed ? <p role="alert">Could not load the character. Reload to retry.</p> : (
        <div className="character-controls">
          <span><kbd>A</kbd><kbd>D</kbd> or <kbd>←</kbd><kbd>→</kbd> Walk</span>
          <span><kbd>R</kbd> Toggle run</span>
          <span><kbd>Space</kbd> Jump</span>
          <span><kbd>Shift</kbd> Roll</span><span><kbd>E</kbd> Pick up</span>
          <span><kbd>I</kbd> Inventory</span>
          <span><kbd>C</kbd> Status</span><span><kbd>M</kbd> Map</span>
          {kit.enabled && <span><kbd>LMB</kbd>{kit.main === 'bow' ? 'Hold to aim, release to fire' : profiles[kit.main].reach ? 'Combo' : 'Attack'}</span>}
          {freeHand(kit.main) && kit.off !== 'none' && <span><kbd>RMB</kbd> Hold to block</span>}
        </div>
      )}
    </main>
  )
}
