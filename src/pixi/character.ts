import { family,guards } from './arsenal'
import { attachment } from './attachment'
import { bagSize, bonuses } from './inventory'
import { cursorFacing, rotate, unit } from './aim'
import aimSheet from '../assets/characters/aim.png'
import type { Point } from './rules'
import { createEffects } from './effects'
import smokeUrl from '../assets/characters/death_smoke.png'
import { GuardWindow, Encounter, type Fighter } from './encounter'
import { createArenaView, loadShots } from './arenaView'
import { shots, type Shot } from './rules'
import { roll } from './balance'
import actions from '../assets/characters/combat/actions.json'
import { useStoreData } from '../stores/storeData'
import { createCombat, createGuard, freeHand, clips as attacks, type Pose, type Equipment } from './combat'
import { createEquipmentView } from './equipmentView'
import { AnimatedSprite, Application, Assets, Rectangle, Texture } from 'pixi.js'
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
    const texture = name==='orb'||name==='big_shield'?await loadTexture(url,24,40):attachment ? await loadTexture(url, 24, 28) : await loadTexture(url)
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
  const [frames, gear, projectiles, sheet, aim] = await Promise.all([loadFrames(), loadEquipment(), loadShots(), loadTexture(smokeUrl,512,384), loadTexture(aimSheet,800,1300)])
  if (signal.aborted) return
  const app = new Application()
  await app.init({ backgroundAlpha: 0, antialias: false, roundPixels: true, autoStart: false })
  // Assets owns cached textures across React remounts.
  const destroy = () => app.destroy(true, { children: true })
  if (signal.aborted) return destroy()
  signal.addEventListener('abort', destroy, { once: true })

  const actor = new AnimatedSprite({ textures: frames.idle, autoUpdate: false })
  actor.anchor.set(clips.origin[0] / clips.size, clips.origin[1] / clips.size)
  gear.aim = aim
  const view = createEquipmentView(gear)
  const scene = createArenaView(projectiles)
  const store = useStoreData
  const arena = new Encounter(store.getState().training, feedback => {
    scene.feedback(feedback.target, feedback.message)
    store.setState(s => ({ log: [feedback, ...s.log].slice(0, 30) }))
  })
  arena.setBonuses(bonuses(store.getState().inventory))
  function publish() {
    const { health, mana, dummyHealth } = arena.vitals
    const old = store.getState().vitals
    if (old.health !== health || old.mana !== mana || old.dummyHealth !== dummyHealth)
      store.setState({ vitals: { health, mana, dummyHealth } })
  }
  const effects = createEffects(sheet,gear)
  const preview = createEquipmentView(gear)
  let lastCanvas: HTMLCanvasElement | null = null
  let checkPortrait = true
  const panelObserver = new MutationObserver(()=>{ checkPortrait = true })
  if (host.parentElement) panelObserver.observe(host.parentElement,{childList:true})
  let lastKit: Equipment | undefined
  function portrait(kit: Equipment) {
    if (!checkPortrait && (!lastCanvas || kit===lastKit)) return
    checkPortrait = false
    const canvas = host.parentElement?.querySelector<HTMLCanvasElement>('.status-panel canvas, .inventory-panel canvas') ?? null
    lastCanvas = canvas
    if (!canvas) return
    lastKit = kit
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0,0,100,100)
    if (kit.enabled || kit.off!=='none') {
      preview.draw(kit,null,0,'idle',0,1,null,0)
      const image = app.renderer.extract.canvas({target:preview.root,frame:new Rectangle(0,0,100,100),resolution:1})
      // Fit wide carried weapons inside the narrow portrait slot.
      const source = image as HTMLCanvasElement
      const pixels = source.getContext('2d')!.getImageData(0,0,100,100).data
      let left = 100, right = 0
      for (let i=0;i<10000;i++) if (pixels[4*i+3]) {
        left = Math.min(left,i%100)
        right = Math.max(right,i%100+1)
      }
      const ratio = Math.min(1,56/(right-left))
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(source,Math.round(50-(left+right)*ratio/2),Math.round(95*(1-ratio)),100*ratio,100*ratio)
    } else ctx.drawImage(frames.idle[0].texture.source.resource as CanvasImageSource,0,0)
  }
  app.stage.addChild(scene.back,effects.back,actor,view.root,effects.front,effects.mask,effects.smoke,scene.front)
  effects.mask.visible = false
  let deathTime = 0
  host.appendChild(app.canvas)

  const guard = createGuard()
  const keys = new Set<string>()
  const timing = new GuardWindow()
  const startup = actions.block_start.frames.reduce((sum,f)=>sum+f.ms,0)
  let guardAt = 0
  let jumpUntil = 0, rollUntil = 0, attackUntil = 0
  let guardHeld = false, attackHeld = false
  let pendingKit: Equipment | undefined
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
    if (event.target instanceof HTMLElement && !event.target.closest('.inventory-panel .item-cell') && event.target.closest('input, textarea, select, button, summary, [contenteditable]')) return
    // A repeat after focus changes cannot start a new press.
    if (event.repeat && !keys.has(event.code)) return
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault()
    if (event.repeat || keys.has(event.code)) return
    const now = performance.now()
    if (event.code === 'KeyF') {
      rollUntil = now + 100
      acceptActions(now)
    }
    if (event.code === 'Space') {
      if (!airborne && !windup && rollFrame<0) windup = jump.anticipation
      else jumpUntil = now + 100
    }
    keys.add(event.code)
  }, options)
  // Observe releases before the focused control can consume them.
  window.addEventListener('keyup', event => keys.delete(event.code), { signal, capture: true })
  function clearInput() {
    combat.release(true)
    if (guard.phase) { guard.clear(); busy(false) }
    keys.clear()
    pointer = pendingTarget = undefined
    jumpUntil = rollUntil = attackUntil = 0
    guardHeld = attackHeld = false
    timing.release()
  }
  window.addEventListener('blur', clearInput, options)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInput()
  }, options)
  window.addEventListener('pagehide', clearInput, options)
  signal.addEventListener('abort', () => {
    combat.reset()
    guard.clear()
    clearInput()
  }, { once: true })

  let state: State = 'idle'
  let facing = 1
  let desiredFacing = 1
  let scale = 1
  let x = 0
  let groundY = 0
  let rollDirection = 1
  let pointer: Point | undefined
  let cursor: Point | undefined
  let pendingTarget: Point | undefined
  let attackTarget: Point | undefined
  let guardAim = {x:1,y:0}
  let stride = 0
  // Store client pixels, then invert CSS layout, stage camera and logical scale.
  function track(e: MouseEvent) {
    if (e.target!==app.canvas || !arena.vitals.health) return
    pointer = {x:e.clientX,y:e.clientY}
    readCursor()
  }
  function readCursor() {
    if (!pointer || !arena.vitals.health) return
    const bounds = app.canvas.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const p = app.stage.toLocal({
      x:(pointer.x-bounds.left)*app.screen.width/bounds.width,
      y:(pointer.y-bounds.top)*app.screen.height/bounds.height,
    })
    cursor = {x:(p.x-app.screen.width/2)/scale,y:(p.y-groundY)/scale}
    // The rig's fixed head axis is at x=50, directly above the feet pivot.
    const dx = cursor.x-(x-app.screen.width/2)/scale
    desiredFacing = cursorFacing(dx,desiredFacing,store.getState().gameplay.facingZone)
    if (!combat.combo) facing=desiredFacing
    guardAim = unit(facing*Math.max(0,dx*facing),cursor.y+elevation+44,facing)
  }
  function localTarget() {
    const point = attackTarget ?? cursor
    if (!point) return
    return [clips.origin[0]+facing*(point.x-(actor.x-app.screen.width/2)/scale),
      clips.origin[1]+point.y-(actor.y-groundY)/scale]
  }
  app.canvas.addEventListener('pointermove',track,options)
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
    arena.swing({ hand: world(pose.main,offset), tip: world(attachment(equipment().main,pose).tip,offset), radius: attacks[clip].profile==='melee_2h' ? 4 : 2 })
  }
  function wantsDefense() {
    const kit=equipment()
    return (rollUntil>performance.now() && !cooldown && !windup && !airborne) ||
      (guardHeld && freeHand(kit.main) && kit.off!=='none')
  }
  const combat = createCombat(event => {
    if (event.type==='combo_step') {
      facing=desiredFacing
      attackId=arena.begin()
    }
    let [px, py] = event.origin
    const [dx, dy] = view.offset(event.clip, event.frame - 1, state, actor.currentFrame)
    const target = localTarget()
    if (target && (event.type==='projectile_release' || event.type==='spell_release')) {
      const pose = attacks[event.clip].frames[event.frame-1]
      const angle = event.clip==='throw_star'?0:view.rotation(event.clip,event.frame-1,target,dx,dy)
      ;[px,py] = rotate(event.weapon==='staff_1h'?attachment(event.weapon,pose).tip:event.origin,pose.shoulder,angle)
    }
    const origin = [actor.x + (px + dx - clips.origin[0]) * scale * facing,
      actor.y + (py + dy - clips.origin[1]) * scale]
    if (event.type === 'hit_start') {
      if (event.step) arena.openWindow(event.step.motion,event.step.damage,event.step.push,event.weapon)
      else arena.openWindow(event.weapon==='melee_2h'?'heavy':equipment().motion)
    } else if (event.type === 'hit_end') arena.closeWindow()
    else if (event.type === 'attack_end') { arena.stop(); attackTarget = undefined }
    else if (event.type === 'projectile_release' || event.type === 'spell_release') {
      arena.release(event.weapon as Shot, world([px,py],[dx,dy]), facing, attackTarget)
      publish()
    }
    app.canvas.dispatchEvent(new CustomEvent('combat', {
      bubbles: true, detail: { ...event, origin, facing, attackId },
    }))
    if (event.type === 'attack_end') busy(false)
  }, sweep, wantsDefense)
  let lastTime = 0
  const advance = () => {
    const now = performance.now()
    combat.advance(now - lastTime)
    lastTime = now
  }
  host.addEventListener('contextmenu', event => event.preventDefault(), options)
  function acceptActions(now: number) {
    if (!arena.vitals.health || rollFrame>=0) return
    const kit = equipment()
    if (combat.canDefend && wantsDefense()) combat.cancel()
    if (combat.clip) return
    if (rollUntil>now && !cooldown && !windup && !airborne && !guard.phase) {
      rollUntil = attackUntil = jumpUntil = 0
      rollDirection = directionInput() || facing
      play('idle')
      rollTime = rollFrame = 0
      busy(true)
      return
    }
    if (guardHeld && freeHand(kit.main) && kit.off!=='none') {
      if (!guard.phase || guard.phase==='block_end') {
        guard.clear()
        guard.press()
        guardAt = now
        const {timedBlockMs,timedCooldownMs} = store.getState().gameplay
        timing.activate(now,timedBlockMs,timedCooldownMs)
        attackUntil = 0
        busy(true)
      }
      return
    }
    if (attackUntil<=now || !kit.enabled || pendingKit!==kit || guard.phase) return
    attackUntil = 0
    if (kit.main==='bow' && !attackHeld) return
    if (kit.main in shots && !arena.canCast(kit.main as Shot)) return
    attackTarget = kit.main in shots && kit.main!=='bow' ? pendingTarget : undefined
    if (kit.main in shots) attackId = arena.begin()
    lastTime = now
    combat.press(kit,store.getState().gameplay)
    busy(!combat.combo)
  }
  // Mouse down/up report each button in a chord, unlike pointer down/up.
  function press(button: number) {
    if (!arena.vitals.health) return
    const now = performance.now()
    if (button===2 && !guardHeld) {
      guardHeld = true
      attackUntil = 0
    } else if (button===0 && !attackHeld) {
      attackHeld = true
      if (!combat.combo && !guardHeld && equipment().enabled) {
        pendingKit = equipment()
        pendingTarget = cursor
        attackUntil = now+120
      }
    } else return
    acceptActions(now)
  }
  function release(button: number) {
    if (button===2) {
      guardHeld = false
      guard.release()
      timing.release()
    } else if (button===0 && attackHeld) {
      attackHeld = false
      if (combat.clip) {
        advance()
        if (combat.clip==='bow_aim') attackTarget = cursor
        combat.release()
      }
    }
  }
  app.canvas.addEventListener('mousedown',e=>{ track(e); press(e.button) },options)
  window.addEventListener('mouseup',e=>{ track(e); release(e.button) },{signal,capture:true})
  app.canvas.addEventListener('pointerdown',e=>{
    if (e.pointerType==='mouse' || !e.isPrimary) return
    e.preventDefault()
    track(e)
    app.canvas.setPointerCapture(e.pointerId)
    press(e.button)
  },options)
  window.addEventListener('pointerup',e=>{
    if (e.pointerType!=='mouse' && e.isPrimary) { track(e); release(e.button) }
  },{signal,capture:true})
  app.canvas.addEventListener('pointercancel',clearInput,options)
  function syncPosition() {
    const margin = Math.min(50 * scale, app.screen.width / 2)
    x = Math.max(margin, Math.min(app.screen.width - margin, x))
    readCursor()
    actor.x = Math.round(x)
    actor.y = groundY - Math.round(elevation * scale)
  }
  function position() {
    syncPosition()
    drawPose()
  }
  function drawPose() {
    const equip = equipment()
    if (rollFrame >= 0) {
      actor.visible = false
      view.root.visible = true
      view.drawRoll(equip, rollFrame)
      view.root.position.copyFrom(actor.position)
      view.root.scale.set(rollDirection * scale, scale)
      return
    }
    const equipped=equip.enabled || equip.off!=='none'
    actor.visible = !equipped
    view.root.visible = equipped
    if (equipped) {
      const sign = view.draw(equip, combat.clip, combat.clip ? combat.frame : 0, state, actor.currentFrame, facing, guard.phase, guard.frame,
        localTarget(),Math.atan2(guardAim.y,guardAim.x*facing))
      view.root.position.copyFrom(actor.position)
      view.root.scale.set(sign * scale, scale)
    }
    actor.scale.set(scale*facing,scale)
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
    if (next.inventory!==prev.inventory) {
      arena.setBonuses(bonuses(next.inventory))
      publish()
      const changed=next.inventory.positions.slice(bagSize).some((id,i)=>id!==prev.inventory.positions[bagSize+i])
      if (changed && combat.combo) {
        combat.cancel()
        attackUntil=0
        pendingKit=undefined
        guardHeld=false
        position()
      }
    }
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
      attackTarget = undefined
      clearInput()
      arena.reset()
      timing.reset()
      deathTime = 0
      actor.mask = view.root.mask = null
      effects.mask.visible = effects.smoke.visible = false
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
    panelObserver.disconnect()
    view.dispose()
    preview.dispose()
    preview.root.destroy({children:true})
    effects.dispose()
    observer.disconnect()
    unsubscribe()
  }, { once: true })

  function play(next: State) {
    if (state === next) return
    state = next
    actor.textures = frames[state]
    actor.loop = clips.states[state].loop
    if (next==='walk' || next==='run') actor.gotoAndStop(0)
    else { stride = 0; actor.gotoAndPlay(0) }
  }
  actor.play()


  function updateJump(dt: number): State | null {
    if (state === 'jump_land' && actor.playing && !windup && jumpUntil<performance.now()) return 'jump_land'
    if (!airborne && !windup && jumpUntil>=performance.now()) {
      jumpUntil = 0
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
    x += scale*arena.advancePush(ticker.deltaMS,(x-app.screen.width/2)/scale,app.screen.width/(2*scale),elevation<87)
    cooldown = Math.max(0, cooldown - ticker.deltaMS)
    acceptActions(performance.now())
    if (rollFrame >= 0) {
      const elapsed = Math.min(ticker.deltaMS, rollDuration - rollTime)
      x += rollDirection * scale * roll.distance * elapsed / rollDuration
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
    if (!combat.clip && rollUntil<=performance.now()) acceptActions(performance.now())
    const speeds = useStoreData.getState().gameplay
    const {main,off}=equipment()
    const blockSpeed=off==='none'?speeds.block:Math.min(1,speeds.block*guards[off].move/.7)
    const multiplier = arena.stats.movementMultiplier * (guard.phase ? blockSpeed : combat.clip ? speeds[family(main)] : 1)
    if (actor.playing) actor.update(ticker)
    const direction = directionInput()
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight')
    const dt = ticker.deltaMS / 1000
    const jumping = updateJump(dt)
    play(jumping ?? (!direction ? 'idle' : running ? 'run' : 'walk'))
    const speed = airborne ? (running ? speeds.airRun : speeds.airWalk)
      : (running ? speeds.run : speeds.walk)
    x += direction * speed * multiplier * scale * dt
    syncPosition()
    if (state==='walk' || state==='run') {
      // Reverse a continuous stride phase without restarting the clip on a flip.
      const times = clips.states[state].ms
      const duration = times.reduce((sum,t)=>sum+t,0)
      stride += direction*facing*speed*multiplier*ticker.deltaMS/(state==='walk'?50:126)/duration
      stride -= Math.floor(stride)
      let end = 0
      const index = times.findIndex(t=>(end+=t)>stride*duration)
      if (actor.currentFrame!==index) actor.gotoAndStop(index)
    }
    if (combat.clip) {
      advance()
      // Accept a held guard or a buffered input on the exact recovery tick.
      if (!combat.clip) acceptActions(performance.now())
    }
    drawPose()
  })
  app.ticker.add(ticker => {
    const kit = equipment()
    portrait(kit)
    const now = performance.now()
    const defending = (guard.phase==='block_start' || guard.phase==='block_hold') && freeHand(kit.main)
    const player: Fighter = {
      x: (actor.x - app.screen.width / 2) / scale, y: (actor.y - groundY) / scale,
      aim:guardAim, arc:kit.off==='big_shield'?guards.big_shield.arc:store.getState().gameplay.shieldArc,
      rollMs: rollFrame >= 0 ? rollTime : -1, facing,
      guard: guard.phase === 'block_hold' && freeHand(kit.main) ? kit.off : 'none',
      defense: defending ? {item:kit.off,window:timing,now,holdAt:guardAt+startup} : undefined,
      height: rollFrame >= 0 ? 50 : 88,
    }
    const alive = arena.vitals.health > 0
    if (combat.clip && arena.blade) sweep(combat.clip,combat.frame)
    arena.step(ticker.deltaMS,player,app.screen.width/(2*scale),-groundY/scale)
    if (alive && !arena.vitals.health) {
      combat.reset()
      attackTarget = undefined
      clearInput()
      rollFrame = -1
      airborne = false
      velocity = windup = 0
      play('idle')
      position()
      busy(false)
    }
    effects.guard(arena.vitals.health && defending ? kit.off : 'none',now-guardAt,actor.x,actor.y,facing,scale,view.off)
    if (!arena.vitals.health) {
      const pose = effects.death(deathTime,Math.round(x),groundY-Math.round(elevation*scale),scale,facing)
      effects.mask.visible = !!pose
      if (pose) {
        actor.mask = view.root.mask = effects.mask
        actor.position.set(pose.x,pose.y)
        view.root.position.copyFrom(actor.position)
      } else actor.visible = view.root.visible = false
      deathTime += ticker.deltaMS
    }
    publish()
    scene.render(arena,player,app.screen.width,groundY,scale,ticker.deltaMS,store.getState().debug)
  })
  app.start()
}
