import type { Equipment } from '../../pixi/combat'
import { useEffect, useState } from 'react'
import { defaults, resolutions, useStoreData, type Display } from '../../stores/storeData'
import GameplaySettings from './GameplaySettings'

export default function DisplaySettings({ kit }: { kit: Equipment }) {
  const display = useStoreData(s => s.display)
  const update = useStoreData(s => s.setDisplay)
  const [full, setFull] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    function sync() {
      const active = document.fullscreenElement === document.documentElement
      setFull(active)
      update({ fullscreen: active })
    }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [update])

  async function toggle() {
    setError(false)
    try {
      if (full) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setError(true)
    }
  }

  return <details className="display-settings" onToggle={event=>{
    if(event.target===event.currentTarget&&event.currentTarget.open)
      window.dispatchEvent(new Event('game-panel'))
  }}>
    <summary>Settings</summary>
    <details open>
    <summary>Display settings</summary>
    <div className="equipment">
      <label>Resolution
        <select value={display.resolution} onChange={e => {
          update({ resolution: e.target.value as Display['resolution'] })
          e.target.blur()
        }}>
          {Object.entries(resolutions).map(([id, label]) =>
            <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label>Character scale
        <select value={display.scale} onChange={e => {
          update({ scale: Number(e.target.value) })
          e.target.blur()
        }}>
          {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}×</option>)}
        </select>
      </label>
      <label className="pixel-toggle">
        <input type="checkbox" checked={display.pixelPerfect}
          onChange={e => { update({ pixelPerfect: e.target.checked }); e.target.blur() }} />
        Pixel-perfect
      </label>
      <button type="button" onClick={e => { e.currentTarget.blur(); void toggle() }}>
        {full ? 'Windowed' : display.fullscreen ? 'Resume fullscreen' : 'Fullscreen'}
      </button>
      <button type="button" onClick={()=>{update(defaults);if(document.fullscreenElement) void document.exitFullscreen()}}>Reset display</button>
      {error && <span role="alert">Fullscreen unavailable in this browser.</span>}
    </div>
    </details>
    <GameplaySettings kit={kit} />
  </details>
}
