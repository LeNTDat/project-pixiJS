import { Encounter, type Fighter } from './encounter'
import { createArenaView, loadShots } from './arenaView'
import { shots, type Shot } from './rules'
import { roll } from './balance'
import actions from '../assets/characters/combat/actions.json'
import { useStoreData } from '../stores/storeData'
import { createCombat, createGuard, freeHand, clips as attacks, type Pose, type Equipment } from './combat'
import { createEquipmentView } from './equipmentView'
import { AnimatedSprite, Application, Assets, Texture } from 'pixi.js'
import clips from '../assets/characters/base/animations.json'

type State = keyof typeof clips.states
// Positive up, in unscaled sprite pixels and seconds.
const jump = { velocity: 404, gravity: 1200, anticipation: 0.1, apexSpeed: 40 }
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
  const [frames, gear, projectiles] = await Promise.all([loadFrames(), loadEquipment(), loadShots()])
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
  const scene = createArenaView(projectiles)
  const store = useStoreData
  const arena = new Encounter(store.getState().training, feedback => {
    scene.feedback(feedback.target, feedback.message)
    store.setState(s => ({ log: [feedback, ...s.log].slice(0, 30) }))
  })
  function publish() {
    const { health, mana, dummyHealth } = arena.vitals
    const old = store.getState().vitals
    if (old.health !== health || old.mana !== mana || old.dummyHealth !== dummyHealth)
      store.setState({ vitals: { health, mana, dummyHealth } })
  }
  app.stage.addChild(scene.back, actor, view.root, scene.front)
  host.appendChild(app.canvas)

  const guard = createGuard()
  const keys = new Set<string>()
  let jumpRequested = false
  let airborne = false
  let windup = 0
  let elevation = 0
  let velocity = 0
  const rollDuration = actions.roll.frames.reduce((sum, pose) => sum + pose.ms, 0)
  let rollTime = 0
  let rollFrame = -1
  let cooldown = 0
  const directionInput = () => Number(keys.has('KeyD') || keys.has('ArrowRight'))
    - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
  const supported = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyF'])
  const options = { signal }
  window.addEventListener('keydown', event => {
    if (!arena.vitals.health || !supported.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, summary, [contenteditable]')) return
    // A repeat after focus changes cannot start a new press.
    if (event.repeat && !keys.has(event.code)) return
    if (event.code === 'KeyF') {
      if (!event.repeat && !keys.has('KeyF') && rollFrame < 0 && !cooldown && !airborne &&
          !windup && !jumpRequested && !combat.clip && !guard.phase) {
        facing = directionInput() || facing
        play('idle')
        rollTime = rollFrame = 0
        busy(true)
      }
    } else if (event.code === 'Space') {
      if (rollFrame >= 0) { event.preventDefault(); return }
      event.preventDefault()
      if (!event.repeat && !keys.has('Space') && !airborne && !windup) jumpRequested = true
    } else if (event.code.startsWith('Arrow')) event.preventDefault()
    keys.add(event.code)
  }, options)
  // Observe releases before the focused control can consume them.
  window.addEventListener('keyup', event => keys.delete(event.code), { signal, capture: true })
  function clearInput() {
    combat.release(true)
    if (guard.phase) { guard.clear(); busy(false) }
    keys.clear()
    jumpRequested = false
  }
  window.addEventListener('blur', clearInput, options)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInput()
  }, options)
  window.addEventListener('pagehide', clearInput, options)
  signal.addEventListener('abort', () => {
    guard.clear()
    keys.clear()
    jumpRequested = false
  }, { once: true })

  let state: State = 'idle'
  let facing = 1
  let scale = 1
  let x = 0
  let groundY = 0
  let attackId = 0
  // World units are unscaled source pixels, relative to arena centre and ground.
  function world(point: number[], offset: number[]) {
    return { x: (actor.x - app.screen.width/2)/scale + (point[0]+offset[0]-clips.origin[0])*facing,
      y: (actor.y-groundY)/scale + point[1]+offset[1]-clips.origin[1] }
  }
  function sweep(clip: keyof typeof attacks, index: number) {
    const pose: Pose = attacks[clip].frames[index]
    if (!pose.impact) return
    const offset = view.offset(clip,index,state,actor.currentFrame)
    arena.swing({ hand: world(pose.main,offset), tip: world(pose.impact,offset), radius: clip==='heavy' ? 4 : 2 })
  }
  const combat = createCombat(event => {
    const [px, py] = event.origin
    const [dx, dy] = view.offset(event.clip, event.frame - 1, state, actor.currentFrame)
    const origin = [actor.x + (px + dx - clips.origin[0]) * scale * facing,
      actor.y + (py + dy - clips.origin[1]) * scale]
    if (event.type === 'hit_start') {
      arena.openWindow(event.weapon === 'melee_2h' ? equipment().heavy ?? 'heavy' : equipment().motion)
    } else if (event.type === 'hit_end') arena.closeWindow()
    else if (event.type === 'attack_end') arena.stop()
    else if (event.type === 'projectile_release' || event.type === 'spell_release') {
      arena.release(event.weapon as Shot, world(event.origin,[dx,dy]), facing)
      publish()
    }
    app.canvas.dispatchEvent(new CustomEvent('combat', {
      bubbles: true, detail: { ...event, origin, facing, attackId },
    }))
    if (event.type === 'attack_end') busy(false)
  }, sweep)
  let lastTime = 0
  const advance = () => {
    const now = performance.now()
    combat.advance(now - lastTime)
    lastTime = now
  }
  host.addEventListener('contextmenu', event => event.preventDefault(), options)
  // Mouse events also report secondary-button changes during a chord.
  app.canvas.addEventListener('mousedown', event => {
    const kit = equipment()
    if (!arena.vitals.health || event.button !== 2 || rollFrame >= 0 || combat.clip || guard.phase || !kit.enabled ||
        !freeHand(kit.main) || kit.off === 'none') return
    guard.press()
    busy(true)
  }, options)
  window.addEventListener('mouseup', event => {
    if (event.button === 2) guard.release()
  }, { signal, capture: true })
  window.addEventListener('pointerup', event => {
    if (event.button === 2) guard.release()
  }, { signal, capture: true })
  app.canvas.addEventListener('pointerdown', event => {
    if (!arena.vitals.health || !event.isPrimary || event.button !== 0 || guard.phase || combat.clip || rollFrame >= 0 ||
        state.startsWith('turn_') || !equipment().enabled) return
    const kit = equipment()
    if (kit.main in shots && !arena.canCast(kit.main as Shot)) return
    attackId = arena.begin()
    lastTime = performance.now()
    combat.press(kit, useStoreData.getState().gameplay)
    busy(true)
    app.canvas.setPointerCapture(event.pointerId)
  }, options)
  window.addEventListener('pointerup', event => {
    if (!event.isPrimary || event.button !== 0 || !combat.clip) return
    advance()
    combat.release()
  }, { signal, capture: true })
  app.canvas.addEventListener('pointercancel', () => { combat.release(true); guard.release() }, options)
  function position() {
    const margin = Math.min(50 * scale, app.screen.width / 2)
    x = Math.max(margin, Math.min(app.screen.width - margin, x))
    actor.x = Math.round(x)
    actor.y = groundY - Math.round(elevation * scale)
    const equip = equipment()
    if (rollFrame >= 0) {
      actor.visible = false
      view.root.visible = true
      view.drawRoll(equip, rollFrame)
      view.root.position.copyFrom(actor.position)
      view.root.scale.set(facing * scale, scale)
      return
    }
    actor.visible = !equip.enabled
    view.root.visible = equip.enabled
    if (equip.enabled) {
      const sign = view.draw(equip, combat.clip, combat.clip ? combat.frame : 0, state, actor.currentFrame, facing, guard.phase, guard.frame)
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
    if (next.training !== prev.training) {
      arena.configure(next.training)
      publish()
    }
    if (next.resetDummy !== prev.resetDummy) {
      arena.resetDummy()
      scene.clear()
      publish()
    }
    if (next.reset !== prev.reset) {
      combat.reset()
      clearInput()
      arena.reset()
      scene.clear()
      rollFrame = -1
      rollTime = cooldown = windup = elevation = velocity = 0
      airborne = false
      busy(false)
      play('idle')
      position()
      publish()
    }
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
    if (!arena.vitals.health) return
    cooldown = Math.max(0, cooldown - ticker.deltaMS)
    if (rollFrame >= 0) {
      const elapsed = Math.min(ticker.deltaMS, rollDuration - rollTime)
      x += facing * scale * roll.distance * elapsed / rollDuration
      rollTime += elapsed
      if (rollTime < rollDuration) {
        let end = 0
        rollFrame = actions.roll.frames.findIndex(pose => (end += pose.ms) > rollTime)
        return position()
      }
      rollFrame = -1
      cooldown = roll.cooldownMs
      busy(false)
      // Resume locomotion without spending the final roll tick twice.
      const dir = directionInput()
      play(!dir ? 'idle' : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 'run' : 'walk')
      return position()
    }
    if (guard.phase) {
      guard.advance(ticker.deltaMS)
      if (!guard.phase) busy(false)
    }
    if (combat.clip) advance()
    const speeds = useStoreData.getState().gameplay
    const multiplier = arena.stats.movementMultiplier * (guard.phase ? speeds.block : combat.clip ? speeds[equipment().main] : 1)
    // Match the original stride distance while leaving jump and turn timing alone.
    actor.animationSpeed = state === 'walk' ? speeds.walk * multiplier / 50
      : state === 'run' ? speeds.run * multiplier / 126 : 1
    actor.update(ticker)
    if (state.startsWith('turn_') && actor.playing) return position()
    const direction = directionInput()
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight')
    const dt = ticker.deltaMS / 1000
    const jumping = updateJump(dt)
    if (!jumping && direction && (combat.clip || guard.phase)) facing = direction
    if (!jumping && direction && direction !== facing) {
      play(direction < 0 ? 'turn_left' : 'turn_right')
    } else {
      play(jumping ?? (!direction ? 'idle' : running ? 'run' : 'walk'))
      const speed = airborne ? (running ? speeds.airRun : speeds.airWalk)
        : (running ? speeds.run : speeds.walk)
      x += direction * speed * multiplier * scale * dt
    }
    position()
  })
  app.ticker.add(ticker => {
    const kit = equipment()
    const player: Fighter = {
      x: (actor.x - app.screen.width / 2) / scale, y: (actor.y - groundY) / scale,
      rollMs: rollFrame >= 0 ? rollTime : -1, facing,
      guard: guard.phase === 'block_hold' && kit.enabled && freeHand(kit.main) ? kit.off : 'none',
      height: rollFrame >= 0 ? 50 : 88,
    }
    const alive = arena.vitals.health > 0
    if (combat.clip && arena.blade) sweep(combat.clip,combat.frame)
    arena.step(ticker.deltaMS,player,app.screen.width/(2*scale),-groundY/scale)
    if (alive && !arena.vitals.health) {
      combat.reset()
      clearInput()
      rollFrame = -1
      airborne = false
      elevation = velocity = windup = 0
      play('idle')
      position()
      busy(false)
    }
    actor.alpha = view.root.alpha = arena.vitals.health ? 1 : .32
    publish()
    scene.render(arena,player,app.screen.width,groundY,scale,ticker.deltaMS,store.getState().debug)
  })
  app.start()
}
