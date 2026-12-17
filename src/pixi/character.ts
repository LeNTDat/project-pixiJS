import { useStoreData } from '../stores/storeData'
import { createCombat, type Equipment } from './combat'
import { createEquipmentView } from './equipmentView'
import { AnimatedSprite, Application, Assets, Texture } from 'pixi.js'
import clips from '../assets/characters/base/animations.json'

type State = keyof typeof clips.states
// Positive up, in unscaled sprite pixels and seconds.
const jump = { velocity: 240, gravity: 800, anticipation: 0.1, apexSpeed: 40 }
const urls = import.meta.glob<string>('../assets/characters/base/*/*.png', {
  eager: true, query: '?url', import: 'default',
})

const equipmentUrls = import.meta.glob<string>('../assets/characters/combat/*/*.png', {
  eager: true, query: '?url', import: 'default',
})

async function loadTexture(url: string, width = clips.size, height = clips.size) {
  const texture = await Assets.load<Texture>(url)
  if (texture.width !== width || texture.height !== height) {
    throw new Error(`Expected ${width}x${height}, received ${texture.width}x${texture.height}`)
  }
  texture.source.scaleMode = 'nearest'
  return texture
}

async function loadEquipment() {
  const entries = await Promise.all(Object.entries(equipmentUrls).map(async ([file, url]) => {
    const [, name, frame] = file.match(/combat\/(\w+)\/frame_(\d+)\.png$/)!
    const attachment = name === 'shield' || name === 'spellbook'
    const texture = attachment ? await loadTexture(url, 24, 28) : await loadTexture(url)
    return [name + '/' + (Number(frame) - 1), texture] as const
  }))
  return Object.fromEntries(entries)
}

async function loadFrames() {
  const entries = await Promise.all(Object.entries(clips.states).map(async ([name, clip]) => {
    const frames = await Promise.all(clip.ms.map(async (time, i) => {
      const file = 'frame_' + String(i + 1).padStart(3, '0') + '.png'
      const url = urls['../assets/characters/base/' + name + '/' + file]
      if (!url) throw new Error('Missing frame ' + name + '/' + file)
      return { texture: await loadTexture(url), time }
    }))
    return [name, frames] as const
  }))
  return Object.fromEntries(entries)
}

export async function mountCharacter(host: HTMLElement, signal: AbortSignal,
  equipment: () => Equipment, busy: (locked: boolean) => void) {
  const [frames, gear] = await Promise.all([loadFrames(), loadEquipment()])
  if (signal.aborted) return
  const app = new Application()
  await app.init({ backgroundAlpha: 0, antialias: false, roundPixels: true, autoStart: false })
  // Assets owns cached textures across React remounts.
  const destroy = () => app.destroy(true, { children: true })
  if (signal.aborted) return destroy()
  signal.addEventListener('abort', destroy, { once: true })

  const actor = new AnimatedSprite({ textures: frames.idle, autoUpdate: false })
  actor.anchor.set(clips.origin[0] / clips.size, clips.origin[1] / clips.size)
  const view = createEquipmentView(gear)
  app.stage.addChild(actor, view.root)
  host.appendChild(app.canvas)

  const keys = new Set<string>()
  let jumpRequested = false
  let airborne = false
  let windup = 0
  let elevation = 0
  let velocity = 0
  const supported = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'])
  const options = { signal }
  window.addEventListener('keydown', event => {
    if (!supported.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, summary, [contenteditable]')) return
    // A repeat after focus changes cannot start a new press.
    if (event.repeat && !keys.has(event.code)) return
    if (event.code === 'Space') {
      if (combat.clip) { event.preventDefault(); return }
      event.preventDefault()
      if (!event.repeat && !keys.has('Space') && !airborne && !windup) jumpRequested = true
    } else if (event.code.startsWith('Arrow')) event.preventDefault()
    keys.add(event.code)
  }, options)
  // Observe releases before the focused control can consume them.
  window.addEventListener('keyup', event => keys.delete(event.code), { signal, capture: true })
  function clearInput() {
    combat.release(true)
    keys.clear()
    jumpRequested = false
  }
  window.addEventListener('blur', clearInput, options)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInput()
  }, options)
  window.addEventListener('pagehide', clearInput, options)
  signal.addEventListener('abort', () => {
    keys.clear()
    jumpRequested = false
  }, { once: true })

  let state: State = 'idle'
  let facing = 1
  let scale = 1
  let x = 0
  let groundY = 0
  const combat = createCombat(event => {
    const [px, py] = event.origin
    const origin = [actor.x + (px - clips.origin[0]) * scale * facing,
      actor.y + (py - clips.origin[1]) * scale]
    app.canvas.dispatchEvent(new CustomEvent('combat', {
      bubbles: true, detail: { ...event, origin, facing },
    }))
    if (event.type === 'attack_end') busy(false)
  })
  let lastTime = 0
  const advance = () => {
    const now = performance.now()
    combat.advance(now - lastTime)
    lastTime = now
  }
  app.canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || combat.clip || airborne ||
        jumpRequested || windup || !clips.states[state].loop || !equipment().enabled) return
    lastTime = performance.now()
    combat.press(equipment())
    busy(true)
    app.canvas.setPointerCapture(event.pointerId)
  }, options)
  app.canvas.addEventListener('pointerup', event => {
    if (!event.isPrimary || event.button !== 0) return
    advance()
    combat.release()
  }, options)
  app.canvas.addEventListener('pointercancel', () => combat.release(true), options)
  function position() {
    const margin = Math.min(50 * scale, app.screen.width / 2)
    x = Math.max(margin, Math.min(app.screen.width - margin, x))
    actor.x = Math.round(x)
    actor.y = groundY - Math.round(elevation * scale)
    const equip = equipment()
    actor.visible = !equip.enabled
    view.root.visible = equip.enabled
    if (equip.enabled) {
      const sign = view.draw(equip, combat.clip, combat.clip ? combat.frame : 0, state, actor.currentFrame, facing)
      view.root.position.copyFrom(actor.position)
      view.root.scale.set(sign * scale, scale)
    }
    // Both turns already include their start and end facing.
    actor.scale.set(scale * (state.startsWith('turn_') ? 1 : facing), scale)
  }
  const textures = [...Object.values(gear), ...Object.values(frames).flat().map(f => f.texture)]
  let filtering: boolean | undefined
  let initialized = false
  function resize() {
    const { resolution, pixelPerfect, scale: nextScale } = useStoreData.getState().display
    const fit = Math.min(host.clientWidth / 16, host.clientHeight / 9)
    if (!fit) return
    // Auto keeps enough vertical room for the full jump on small screens.
    const units = resolution === 'auto'
      ? Math.min(240, Math.max(Math.floor(fit), Math.ceil(nextScale * (clips.origin[1] +
          jump.velocity ** 2 / (2 * jump.gravity)) / 7.2)))
      : Number(resolution) / 16
    const width = units * 16
    const height = units * 9
    // Integral density keeps sprite texels aligned and caps the buffer at 4K.
    const density = Math.min(Math.max(1, Math.round(window.devicePixelRatio || 1)), Math.floor(3840 / width))
    const worldX = initialized ? (x - app.screen.width / 2) / scale : 0
    if (!initialized || app.screen.width !== width || app.renderer.resolution !== density) {
      app.renderer.resize(width, height, density)
    }
    initialized = true
    const canvas = app.canvas
    canvas.style.width = fit * 16 + 'px'
    canvas.style.height = fit * 9 + 'px'
    if (filtering !== pixelPerfect) {
      filtering = pixelPerfect
      for (const texture of textures) texture.source.scaleMode = pixelPerfect ? 'nearest' : 'linear'
      canvas.style.imageRendering = pixelPerfect ? 'pixelated' : 'auto'
    }
    groundY = Math.round(height * 0.8)
    scale = nextScale
    x = width / 2 + worldX * scale
    position()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  window.addEventListener('resize', resize, options)
  const unsubscribe = useStoreData.subscribe((next, prev) => {
    if (next.display !== prev.display) resize()
  })
  signal.addEventListener('abort', () => {
    observer.disconnect()
    unsubscribe()
  }, { once: true })

  function play(next: State) {
    if (state === next) return
    state = next
    actor.textures = frames[state]
    actor.loop = clips.states[state].loop
    actor.gotoAndPlay(0)
  }
  actor.play()
  actor.onComplete = () => {
    if (state === 'turn_left') facing = -1
    if (state === 'turn_right') facing = 1
  }

  function updateJump(dt: number): State | null {
    if (state === 'jump_land' && actor.playing) return 'jump_land'
    if (jumpRequested) {
      jumpRequested = false
      windup = jump.anticipation
    }
    if (windup > 0) {
      const elapsed = Math.min(dt, windup)
      windup -= elapsed
      dt -= elapsed
      if (windup > 0) return 'jump_start'
      velocity = jump.velocity
      airborne = true
    }
    if (!airborne) return null
    // Integrate constant acceleration independently of sprite frame timing.
    elevation += velocity * dt - 0.5 * jump.gravity * dt * dt
    velocity -= jump.gravity * dt
    // Ignore subpixel round-off at the ground crossing.
    if (elevation <= 1e-6 && velocity < 0) {
      elevation = velocity = 0
      airborne = false
      return 'jump_land'
    }
    if (Math.abs(velocity) <= jump.apexSpeed) return 'jump_air'
    return velocity > 0 ? 'jump_up' : 'jump_fall'
  }
  app.ticker.add(ticker => {
    if (combat.clip) {
      advance()
      if (combat.clip) return position()
    }
    actor.update(ticker)
    if (state.startsWith('turn_') && actor.playing) return position()
    const direction = Number(keys.has('KeyD') || keys.has('ArrowRight'))
      - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight')
    const dt = ticker.deltaMS / 1000
    const jumping = updateJump(dt)
    if (!jumping && direction && direction !== facing) {
      play(direction < 0 ? 'turn_left' : 'turn_right')
    } else {
      play(jumping ?? (!direction ? 'idle' : running ? 'run' : 'walk'))
      // Stance foot moves 5 px per walk frame, 9 px per run frame.
      x += direction * (running ? 126 : 50) * scale * dt
    }
    position()
  })
  app.start()
}
