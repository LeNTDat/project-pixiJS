import {ResourceQuote} from './resourceQuote'
import {aimTransitionMs,ballisticAim,blendAngle,launcher,type Launcher} from './ballisticAim'
import {characterSize,portraitFrame,portraitRect} from './characterSize'
import {loadEquipment,loadTexture,loadStrips} from './gearTextures'
import {owners,artwork,armorTexture,itemArt} from './armor'
import {resonanceView} from './resonanceView'
import royalUrl from '../assets/sets/royal.png'
import wornUrl from '../assets/sets/worn.png'
import {CombatFocus} from './target'
import {cost} from './stamina'
import {qualityOf} from './equipmentData'
import {catalog,applyWear,repair,awaken} from './inventory'
import {Sprite,Text} from 'pixi.js'
import {drop,pickup,tickGround,groundVisible} from './ground'
const icons=import.meta.glob<string>('../assets/inventory/item-*.png',{eager:true,query:'?url',import:'default'})
import { family,guards,profiles } from './arsenal'
import { attachment,swordEdge } from './attachment'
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
import {loadEnemy} from './enemyView'
import { lab,enemyLab,useStoreData } from '../stores/storeData'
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

// Ignore transparent padding when sizing world sprites. Never mutate cached UI textures.
function visibleBounds(tex:Texture){
  const canvas=document.createElement('canvas')
  canvas.width=tex.width;canvas.height=tex.height
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(tex.source.resource as CanvasImageSource,0,0)
  const pixels=ctx.getImageData(0,0,tex.width,tex.height).data
  let left=tex.width,top=tex.height,right=0,bottom=0
  for(let y=0;y<tex.height;y++)for(let x=0;x<tex.width;x++)if(pixels[(x+y*tex.width)*4+3]){
    left=Math.min(left,x);right=Math.max(right,x+1)
    top=Math.min(top,y);bottom=Math.max(bottom,y+1)
  }
  return new Rectangle(left,top,right-left,bottom-top)
}
export const groundStyle={fraction:.32,labelMargin:10}
export async function mountCharacter(host: HTMLElement, signal: AbortSignal,
  equipment: () => Equipment, busy: (locked: boolean) => void) {
  const items:Record<string,Texture>={}
  const loading=new Set<string>()
  async function loadIcon(key:string,url:string){
    if(items[key]||loading.has(key))return
    loading.add(key)
    try{
      const tex=await Assets.load<Texture>(url)
      tex.source.scaleMode='nearest'
      if(!signal.aborted)items[key]=new Texture({source:tex.source,frame:visibleBounds(tex)})
    }finally{loading.delete(key)}
  }
  // Material variants need a Pixi texture only while dropped in the world.
  await Promise.all(Object.entries(icons).map(([path,url])=>{
    const key=path.split('item-')[1].slice(0,-4)
    if(catalog[key])return loadIcon(key,url)
  }))
  const [frames, gear, projectiles, sheet, aim] = await Promise.all([loadFrames(), loadEquipment(), loadShots(), loadTexture(smokeUrl,512,384), loadTexture(aimSheet,800,1300)])
  if (signal.aborted) return
  const app = new Application()
  await app.init({ backgroundAlpha: 0, antialias: false, roundPixels: true, autoStart: false })
  // Assets owns cached textures across React remounts.
  const destroy = () => app.destroy(true, { children: true })
  if (signal.aborted) return destroy()
  signal.addEventListener('abort', destroy, { once: true })

  const standing=visibleBounds(frames.idle[0].texture).height
  const actor = new AnimatedSprite({ textures: frames.idle, autoUpdate: false })
  actor.anchor.set(clips.origin[0] / clips.size, clips.origin[1] / clips.size)
  gear.aim = aim
  items.royal=await Assets.load<Texture>(royalUrl)
  items.royal.source.scaleMode='nearest'
  items.worn=await loadTexture(wornUrl,96,256)
  const view = createEquipmentView(gear,items)
  let loadedKit:Equipment|undefined
  function prepare(kit:Equipment){
    if(kit===loadedKit)return
    loadedKit=kit
    if(kit.standard){
      const ids=[kit.main,kit.off,kit.main==='bow'?'arrow_quiver':'bolt_quiver']
      void loadStrips(gear,kit.standard.quiver?ids:ids.slice(0,2)).then(()=>{if(!signal.aborted)checkPortrait=true})
    }
    for(const id of new Set(owners.map(slot=>artwork(kit,slot)))){
      if(id<3||items['armor'+id])continue
      void armorTexture(id).then(tex=>{
        if(signal.aborted)return
        items['armor'+id]=tex
        checkPortrait=true
      })
    }
  }
  const scene = createArenaView(projectiles,gear)
  const store = useStoreData
  const focus=new CombatFocus()
  const arena = new Encounter(store.getState().training, feedback => {
    if(feedback.target==='dummy'&&!feedback.message.startsWith('DOT'))focus.attack('dummy')
    if(feedback.message!=='LOW MANA')scene.feedback(feedback.target, feedback.message)
    store.setState(s => ({ log: [feedback, ...s.log].slice(0, 30) }))
  })
  arena.enemies.prepare=loadEnemy
  store.setState({enemies:arena.enemies})
  signal.addEventListener('abort',()=>{
    arena.enemies.clear()
    if(store.getState().enemies===arena.enemies)store.setState({enemies:null,autoSpawn:false})
  },{once:true})
  const quote=new ResourceQuote()
  const label=new Text({text:'',style:{fontFamily:'monospace',fontSize:11,fontWeight:'bold',stroke:{color:0x101523,width:2}}})
  label.anchor.set(.5,1)
  arena.onReject=kind=>quote.reject(kind)
  signal.addEventListener('abort',()=>quote.clear(),{once:true})
  const stamina=arena.stamina
  stamina.configure(store.getState().gameplay)
  stamina.reset()
  arena.setBonuses(bonuses(store.getState().inventory))
  arena.reset()
  const powers=arena.powers
  let repairClock=0,uiClock=0,chargeStart=0,rounds=0
  powers.progress=(kind,n)=>{
    if(enemyLab)return
    const state=store.getState()
    if(!state.inventory.items.some(it=>it.trait?.state==='SEALED'))return
    const next=awaken(state.inventory,kind,n)
    if(next!==state.inventory)state.setInventory(next)
  }
  arena.onWear=event=>{
    const state=store.getState(),next=applyWear(state.inventory,event)
    if(next!==state.inventory){
      state.setInventory(next)
      if(event==='shield'&&equipment().off==='none'){
        guard.clear();guardHeld=false;timing.release();busy(false)
      }
    }
  }
  function publish() {
    const { health, mana, dummyHealth } = arena.vitals
    if(store.getState().combatTarget!==focus.id)store.setState({combatTarget:focus.id})
    const meters=store.getState().meters
    if(fx.meters.length||arena.effects.dummy.meters.length||meters.player.length||meters.dummy.length)
      store.setState({meters:{player:structuredClone(fx.meters),dummy:structuredClone(arena.effects.dummy.meters)}})
    const s=store.getState()
    if(s.energy!==stamina.value||s.regen!==stamina.rate||s.running!==stamina.running)
      store.setState({energy:stamina.value,regen:stamina.rate,running:stamina.running})
    const old = s.vitals
    if (old.health !== health || old.mana !== mana || old.dummyHealth !== dummyHealth)
      store.setState({ vitals: { health, mana, dummyHealth } })
  }
  const effects = createEffects(sheet,gear)
  const preview = createEquipmentView(gear,items)
  let lastCanvas: HTMLCanvasElement | null = null
  let checkPortrait = true
  const panelObserver = new MutationObserver(()=>{ checkPortrait = true })
  if (host.parentElement) panelObserver.observe(host.parentElement,{childList:true})
  if(import.meta.env.DEV&&lab)window.addEventListener('lab-portrait',()=>{checkPortrait=true},{signal})
  let lastKit: Equipment | undefined
  function portrait(kit: Equipment) {
    if (!checkPortrait && (!lastCanvas || kit===lastKit)) return
    checkPortrait = false
    const canvas = (import.meta.env.DEV&&lab?host.parentElement?.querySelector<HTMLCanvasElement>('dialog[open] .lab-portrait'):null)
      ?? host.parentElement?.querySelector<HTMLCanvasElement>('.status-panel canvas, .inventory-panel canvas') ?? null
    lastCanvas = canvas
    if (!canvas) return
    lastKit = kit
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.imageSmoothingEnabled=false
    const {x,y,width,height,scale}=portraitFrame
    const [left,top,w,h]=portraitRect()
    if (kit.enabled || kit.off!=='none'||!!kit.layers) {
      preview.draw(kit,null,0,'idle',0,1,null,0)
      const source=app.renderer.extract.canvas({target:preview.root,frame:new Rectangle(x,y,width,height),resolution:1})
      ctx.drawImage(source as HTMLCanvasElement,left,top,w,h)
    } else {
      const side=characterSize.size*scale
      ctx.drawImage(frames.idle[0].texture.source.resource as CanvasImageSource,left-x*scale,top-y*scale,side,side)
    }
  }
  const resonance=resonanceView(view.root,powers)
  app.stage.addChild(scene.back,effects.back,actor,view.root,resonance.root,effects.front,effects.mask,effects.smoke,scene.front,label)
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
  const fx=arena.effects.player
  const directionInput = () => fx.direction(Number(keys.has('KeyD') || keys.has('ArrowRight'))
    - Number(keys.has('KeyA') || keys.has('ArrowLeft')))
  const supported = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyR','KeyE','KeyV'])
  const options = { signal }
  if(import.meta.env.DEV&&lab)window.addEventListener('equipment-probe',event=>{
    const kind=(event as CustomEvent<string>).detail
    if(kind==='restore'){quote.clear();arena.reset()}
    else if(kind==='activate')powers.activate(cursor??{x:arena.dummyX,y:-40})
    else if(kind==='lethal'||kind==='low'){
      arena.vitals.health=kind==='lethal'?0:arena.stats.maxHealth*.25
      powers.survive()
    }
    publish()
  },options)
  window.addEventListener('keydown', event => {
    if (!arena.vitals.health || !supported.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return
    if(event.target instanceof HTMLElement&&event.target!==document.body&&!host.parentElement?.contains(event.target))return
    if (event.target instanceof HTMLElement && !event.target.closest('.inventory-panel .item-cell') && event.target.closest('input, textarea, select, button, summary, [contenteditable]')) return
    // A repeat after focus changes cannot start a new press.
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault()
    if (event.repeat || keys.has(event.code)) return
    const now = performance.now()
    if(fx.disabled||document.querySelector('.world-atlas'))return
    if(event.code==='KeyV'){
      if(!combat.clip&&!guard.phase&&rollFrame<0&&!document.querySelector('.inventory-panel,.status-panel')){
        readCursor()
        if(powers.activate(cursor??{x:worldX(),y:-40})){clearInput();publish()}
      }
      return
    }
    if(event.code==='KeyE'){
      const s=store.getState()
      if(!s.exchange(pickup(s,worldX(),elevation,powers.pickup))&&s.ground.some(g=>Math.hypot(g.x-worldX(),elevation)<=powers.pickup))
        scene.feedback('player','Cannot pick up')
    }
    if(document.querySelector('.inventory-panel,.status-panel')&&event.code!=='KeyE')return
    if(event.code==='KeyR'){
      if(stamina.value>0)stamina.running=!stamina.running
      else if(!fx.rooted&&!powers.channeling&&rollFrame<0)quote.reject('Stamina')
    }
    if (event.code.startsWith('Shift')&&!fx.rooted) {
      rollUntil = now + 100
      acceptActions(now)
    }
    if (event.code === 'Space'&&!fx.rooted) {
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
    stamina.running=false
    windup=chargeStart=powers.charge=0
    pointer = pendingTarget = undefined
    jumpUntil = rollUntil = attackUntil = 0
    guardHeld = attackHeld = false
    timing.release()
  }
  window.addEventListener('game-panel',clearInput,options)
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
  let lunged=false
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
    const id=equipment().main
    if(pose.second){
      const paired=id==='dual_dagger'
      if(clip==='knife_drive'&&index===3&&!paired&&!lunged){
        lunged=true
        const gap=((arena.enemies.focus()?.x??arena.dummyX)-(x-app.screen.width/2)/scale)*facing
        const advance=swordEdge*(1-profiles.dagger.reach/profiles.melee_1h.reach)
        x+=facing*scale*Math.min(advance,Math.max(0,gap-32))
        syncPosition()
      }
      const strike=(hand:number[],tip:number[],lane:number)=>arena.swing({
        hand:world(hand,offset),tip:world(tip,offset),radius:2},lane)
      if(pose.side!=='far')strike(pose.main,pose.impact,0)
      if(paired&&pose.side!=='near')strike(pose.off,pose.second,1)
      return
    }
    const sword=clip==='gs_slash'||clip==='gs_thrust'
    const hand=sword?pose.main.map((p,i)=>p+(pose.impact![i]-p)*7/74):pose.main
    arena.swing({hand:world(hand,offset),tip:world(attachment(equipment().main,pose).tip,offset),
      radius:sword?(clip==='gs_thrust'?4:6):attacks[clip].profile==='melee_2h'?4:2})
  }
  function wantsDefense() {
    const kit=equipment()
    return (stamina.value>=stamina.settings.stRoll && rollUntil>performance.now() && !cooldown && !windup && !airborne) ||
      (guardHeld && freeHand(kit.main) && kit.off!=='none')
  }
  let releasedAngle=0
  function firingSolution(kind:Launcher,target:number[]){
    // Use the last loaded pose, not the empty weapon's recoil pivot.
    const [dx,dy]=view.offset(kind==='bow'?'bow_aim':'crossbow_fire',0,state,actor.currentFrame)
    return ballisticAim(kind,target,dx,dy,arena.projectileSpeed(kind))
  }
  const combat = createCombat(event => {
    if (event.type==='combo_step') {
      if(!['melee_2h','dagger','dual_dagger'].includes(event.weapon)||event.opening)facing=desiredFacing
      powers.opening=!!event.opening;powers.final=!!event.final
      lunged=false
      attackId=arena.begin(event.comboId)
    }
    let [px, py] = event.origin
    const [dx, dy] = view.offset(event.clip, event.frame - 1, state, actor.currentFrame)
    const target = localTarget()
    const kind=launcher(event.clip)
    let initial:{vx:number,vy:number}|undefined
    if(kind&&target&&event.type==='projectile_release'){
      const solution=firingSolution(kind,target)
      releasedAngle=solution.angle
      // Release can run between ticks (mouseup) or after locomotion advanced.
      // Commit the exact loaded transform before handing the shot to physics.
      view.draw(equipment(),kind==='bow'?'bow_aim':'crossbow_fire',0,state,actor.currentFrame,
        facing,null,0,target,0,trailingBackward,releasedAngle)
      view.root.position.copyFrom(actor.position)
      view.root.scale.set(facing*scale,scale)
      initial={vx:solution.vx*facing,vy:solution.vy}
      px=solution.origin[0]-dx
      py=solution.origin[1]-dy
    }else if (target && (event.type==='projectile_release' || event.type==='spell_release')) {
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
    else if (event.type === 'attack_end') { if(event.weapon==='dual_dagger')powers.counts.shadow=0; arena.stop(); attackTarget = undefined }
    else if (event.type === 'projectile_release' || event.type === 'spell_release') {
      if(event.weapon==='crossbow')rounds=powers.has(30)?(rounds+1)%3:0
      arena.release(event.weapon as Shot, world([px,py],[dx,dy]), facing, attackTarget,initial)
      if(event.weapon==='shuriken'){
        const shot=arena.shots.find(s=>s.id===attackId&&s.owner==='player')
        if(shot)shot.material=equipment().standard?.main
      }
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
    if(!equipment().enabled&&combat.combo)combat.cancel()
    const quick=['bow_draw','crossbow_reload','staff_cast','wand_cast'].includes(combat.clip??'')?powers.quick:1
    const reload=combat.clip==='crossbow_reload'?1-powers.val(30,0,.25):1
    combat.advance((now-lastTime)*fx.attackSpeed*arena.attackSpeed*arena.clipSpeed(combat.clip)/(quick*reload),powers.has(30)&&rounds!==0)
    lastTime = now
  }
  host.addEventListener('contextmenu', event => event.preventDefault(), options)
  function acceptActions(now: number) {
    if (fx.disabled || powers.channeling || !arena.vitals.health || rollFrame>=0) return
    const kit = equipment()
    if(stamina.value<stamina.settings.stRoll&&rollUntil>now){
      if(!combat.clip&&!powers.fortress&&!fx.rooted&&!cooldown&&!windup&&!airborne)quote.reject('Stamina')
      rollUntil=0
    }
    if (combat.canDefend && wantsDefense()) combat.cancel()
    if (combat.clip) return
    if (!powers.fortress && !fx.rooted && rollUntil>now && !cooldown && !windup && !airborne && !guard.phase) {
      if(!stamina.spend(stamina.settings.stRoll))return
      rollUntil = attackUntil = jumpUntil = 0
      powers.roll()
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
    if (!fx.canAttack || attackUntil<=now || !kit.enabled || pendingKit!==kit || guard.phase) return
    attackUntil = 0
    if (kit.main==='bow' && !attackHeld) return
    if (kit.main in shots && !arena.canCast(kit.main as Shot)) return
    const required=cost(kit.main,stamina.settings)*powers.flow
    if(required>stamina.value){quote.reject('Stamina');return}
    attackTarget = kit.main in shots && kit.main!=='bow' ? pendingTarget : undefined
    if (kit.main in shots) attackId = arena.begin()
    lastTime = now
    combat.press(kit,store.getState().gameplay)
    if(combat.clip)stamina.spend(required)
    busy(!combat.combo)
  }
  // Mouse down/up report each button in a chord, unlike pointer down/up.
  function press(button: number) {
    if(document.querySelector('.world-atlas'))return
    if(fx.disabled||(!fx.canAttack&&button===0))return
    if (!arena.vitals.health) return
    const now = performance.now()
    if (button===2 && !guardHeld) {
      guardHeld = true
      attackUntil = 0
    } else if (button===0 && !attackHeld) {
      attackHeld = true
      if(powers.has(38)&&!combat.clip&&!guardHeld&&!powers.channeling){chargeStart=now;return}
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
      if(chargeStart){
        const now=performance.now()
        powers.charge=Math.min(1,(now-chargeStart)/1500);chargeStart=0
        pendingKit=equipment();pendingTarget=cursor;attackUntil=now+120;acceptActions(now)
        if(!combat.clip)powers.charge=0
        return
      }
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
  let heldAim:{x:number,y:number,angle:number,time:number,changed:number}|undefined
  function physicalAngle(target?:number[]){
    if(combat.clip!=='bow_aim')heldAim=undefined
    const clip=combat.clip,kind=launcher(clip)
    if(!kind||!target)return
    const t=combat.elapsedMs,ends=combat.boundaries
    const duration=ends[ends.length-1]
    if(clip==='bow_release'||clip==='crossbow_fire'&&combat.frame>0){
      const recovery=clip==='bow_release'?ends[0]:ends[1]
      return blendAngle(releasedAngle,0,(t-recovery)/Math.max(1,duration-recovery))
    }
    const angle=firingSolution(kind,target).angle
    // Crossbow releases on entry to frame two. Finish early enough to display
    // the locked rail before the event, including custom attack timings.
    if(clip==='bow_aim'&&cursor){
      // Ease cursor changes, not the player's motion relative to a fixed point.
      // Mouseup always samples the actual target, never this visual filter.
      const now=performance.now()
      if(!heldAim)heldAim={...cursor,angle,time:now,changed:now-aimTransitionMs}
      if(heldAim.x!==cursor.x||heldAim.y!==cursor.y){
        heldAim.x=cursor.x
        heldAim.y=cursor.y
        heldAim.changed=now
      }
      const delta=angle-heldAim.angle
      const weight=1-Math.exp(-5*(now-heldAim.time)/Math.max(1,aimTransitionMs))
      heldAim.angle=now-heldAim.changed>=aimTransitionMs?angle:
        heldAim.angle+Math.atan2(Math.sin(delta),Math.cos(delta))*weight
      heldAim.time=now
      return heldAim.angle
    }
    const window=Math.min(aimTransitionMs,(kind==='bow'?duration:ends[0])*.55)
    return blendAngle(0,angle,t/Math.max(1,window))
  }
  // Replay the sampled pose without creating a second combat controller.
  // Shadow Dance damage already runs through PowerState's secondary queue.
  let shadow:ReturnType<typeof createEquipmentView>|undefined
  const replay:{at:number,x:number,y:number,sign:number,kit:Equipment,clip:keyof typeof attacks,frame:number,motion:State,step:number}[]=[]
  function shadowDance(kit:Equipment){
    const now=performance.now()
    if(kit.main!=='dual_dagger'||!powers.has(15)||!arena.vitals.health){
      replay.length=0
      if(shadow)shadow.root.visible=false
      return
    }
    if(powers.counts.shadow&&combat.clip){
      if(!shadow){
        shadow=createEquipmentView(gear,items)
        shadow.root.tint=0x947bff
        shadow.root.alpha=.48
        shadow.root.visible=false
        app.stage.addChildAt(shadow.root,app.stage.getChildIndex(view.root))
      }
      replay.push({at:now+150,x:actor.x,y:actor.y,sign:facing,kit,clip:combat.clip,frame:combat.frame,motion:state,step:actor.currentFrame})
    }
    if(!shadow)return
    while(replay.length&&replay[0].at<=now){
      const p=replay.shift()!
      shadow.draw(p.kit,p.clip,p.frame,p.motion,p.step,p.sign,null,0)
      shadow.root.position.set(p.x-p.sign*8*scale,p.y)
      shadow.root.scale.set(p.sign*scale,scale)
      shadow.root.visible=true
    }
    if(!replay.length)shadow.root.visible=false
  }
  let trailingBackward=false
  function drawPose() {
    const equip = equipment()
    prepare(equip)
    shadowDance(equip)
    if (rollFrame >= 0) {
      actor.visible = false
      view.root.visible = true
      view.drawRoll(equip, rollFrame)
      view.root.position.copyFrom(actor.position)
      view.root.scale.set(rollDirection * scale, scale)
      return
    }
    const equipped=equip.enabled || equip.off!=='none'||!!equip.layers
    actor.visible = !equipped
    view.root.visible = equipped
    if (equipped) {
      const target=localTarget()
      const sign = view.draw(equip, combat.clip, combat.clip ? combat.frame : 0, state, actor.currentFrame, facing, guard.phase, guard.frame,
        target,Math.atan2(guardAim.y,guardAim.x*facing),trailingBackward,physicalAngle(target))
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
    if(next.command&&next.command!==prev.command)arena.command(next.command)
    if (next.inventory!==prev.inventory) {
      arena.setBonuses(bonuses(next.inventory))
      publish()
      const changed=next.inventory.positions.slice(bagSize).some((id,i)=>id!==prev.inventory.positions[bagSize+i])
      if(changed){clearInput();rounds=0}
      if (changed && combat.combo) {
        combat.cancel()
        attackUntil=0
        pendingKit=undefined
        guardHeld=false
        position()
      }
    }
    if(next.gameplay!==prev.gameplay)stamina.configure(next.gameplay)
    if (next.display !== prev.display) resize()
    if (next.training !== prev.training) {
      arena.configure(next.training)
      publish()
    }
    if(next.reset!==prev.reset||next.resetDummy!==prev.resetDummy)focus.clear()
    if (next.resetDummy !== prev.resetDummy) {
      arena.resetDummy()
      scene.clear()
      publish()
    }
    if (next.reset !== prev.reset) {
      combat.reset()
      attackTarget = undefined
      clearInput()
      quote.clear()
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
    shadow?.dispose()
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
  const worldX=()=>(x-app.screen.width/2)/scale
  const sprites=new Map<string,{sprite:Sprite,label:Text}>()
  store.setState({dropItem:(index,id)=>{
    const s=store.getState()
    if(!arena.vitals.health||!items[s.inventory.items.find(it=>it.id===id)?.definition??''])return false
    return s.exchange(drop(s,index,id,worldX()+facing*12))
  }})
  signal.addEventListener('abort',()=>store.setState({dropItem:()=>false}),{once:true})
  function drawGround(ms:number){
    const current=store.getState().ground
    if(!current.length&&!sprites.size)return
    const ground=tickGround(current,ms)
    if(ground.length||sprites.size)store.setState({ground})
    for(const [id,{sprite,label}] of sprites)if(!ground.some(g=>g.item.id===id)){
      label.destroy()
      sprite.destroy()
      sprites.delete(id)
    }
    const occupied:{x:number,y:number,w:number}[]=[]
    for(const {item,x,age} of ground){
      let visual=sprites.get(item.id)
      if(!visual){
        const key=itemArt(item)
        if(!items[key]){
          const url=icons['../assets/inventory/item-'+key+'.png']
          if(url)void loadIcon(key,url)
          continue
        }
        const sprite=new Sprite(items[key])
        const def=catalog[item.definition]
        const label=new Text({text:def.name,style:{fontFamily:'monospace',fontWeight:'bold',fontSize:16,
          fill:qualityOf(item).color||item.rarityColor||def.rarityColor||'#ffefd0',stroke:{color:'#101223',width:3}}})
        label.anchor.set(.5,1)
        sprite.anchor.set(.5,1)
        visual={sprite,label}
        sprites.set(item.id,visual)
        app.stage.addChild(sprite,label)
      }
      const {sprite,label}=visual
      sprite.scale.set(Math.ceil(standing*groundStyle.fraction*scale)/sprite.texture.height)
      sprite.position.set(app.screen.width/2+x*scale,groundY-scale*8*Math.sin(Math.PI*Math.min(1,age/320)))
      sprite.visible=groundVisible(age)
      label.scale.set(Math.ceil(Math.max(1,scale*.5,app.screen.width/app.canvas.clientWidth*.75)))
      const w=label.width/2
      const lx=Math.min(app.screen.width-w,Math.max(w,sprite.x))
      let ly=groundY-(standing+groundStyle.labelMargin)*scale
      while(occupied.some(b=>Math.abs(b.x-lx)<b.w+w+4&&Math.abs(b.y-ly)<label.height+2))ly-=label.height+2
      occupied.push({x:lx,y:ly,w})
      label.position.set(Math.round(lx),Math.round(Math.max(label.height,ly)))
    }
  }
  let moving=false, staminaAction=false
  function advancePlayer(ticker:import('pixi.js').Ticker){
    moving=staminaAction=false
    if(arena.vitals.health)drawGround(ticker.deltaMS)
    if (!arena.vitals.health) return
    if(fx.rooted){
      windup=jumpUntil=rollUntil=0
      if(rollFrame>=0){rollFrame=-1;busy(false)}
    }
    if(!fx.canAttack){
      if(combat.clip){combat.reset();arena.stop()}
      attackHeld=false;attackUntil=0
      if(fx.disabled){guardHeld=false;guard.clear();timing.release()}
      busy(!!guard.phase)
    }
    x += scale*arena.advancePush(ticker.deltaMS,(x-app.screen.width/2)/scale,app.screen.width/(2*scale),elevation<87)
    cooldown = Math.max(0, cooldown - ticker.deltaMS)
    acceptActions(performance.now())
    if (rollFrame >= 0) {
      staminaAction=true
      const elapsed = Math.min(ticker.deltaMS, rollDuration - rollTime)
      x += rollDirection * scale * roll.distance*(1+powers.val(57,.3,.375)) * elapsed / rollDuration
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
      play(!dir ? 'idle' : stamina.running ? 'run' : 'walk')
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
    const multiplier = (powers.channeling?0:powers.move)*fx.speed * arena.stats.movementMultiplier * (guard.phase ? blockSpeed : combat.clip ? speeds[family(main)] : 1)
    if (actor.playing) actor.update(ticker)
    const direction = directionInput()
    const running = stamina.running
    const dt = ticker.deltaMS / 1000
    const jumping = updateJump(dt)
    play(jumping ?? (!direction ? 'idle' : running ? 'run' : 'walk'))
    const speed = airborne ? (running ? speeds.airRun : speeds.airWalk)
      : (running ? speeds.run : speeds.walk)
    const before=Math.max(50*scale,Math.min(app.screen.width-50*scale,x))
    x += direction * speed * multiplier * scale * dt
    syncPosition()
    moving=before!==x
    trailingBackward=(x-before)*facing<0
    staminaAction=!!combat.clip&&cost(main,stamina.settings)>0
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
  }
  app.ticker.add(ticker => {
    if(document.hidden)return
    repairClock+=ticker.deltaMS
    if(repairClock>=1000){
      const state=store.getState(),next=repair(state.inventory,repairClock)
      if(next!==state.inventory)state.setInventory(next)
      repairClock=0
    }
    advancePlayer(ticker)
    powers.committed=combat.combo
    powers.moving=moving||rollFrame>=0||airborne
    uiClock+=ticker.deltaMS
    if(uiClock>=100){
      uiClock=0
      if(arena.enemies.list.length||enemyLab||store.getState().enemyTick)store.setState({enemyTick:arena.enemies.list.length||enemyLab?arena.enemies.time:0})
      const id=powers.power,key='R'+id
      window.dispatchEvent(new CustomEvent('resonance',{detail:{id,seconds:Math.ceil(Math.max(0,(powers.cooldown[key]??0)-powers.time)/1000),active:powers.mode===id,armor:powers.defend(arena.stats).physicalDefense,res:powers.defend(arena.stats).res,move:powers.move,attack:arena.attackSpeed,mpRate:powers.mpRate,hpRate:powers.hpRate}}))
    }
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
    // Send only the visible motion and its current animation phase, never input or buffered actions.
    if(arena.enemies.list.length){
      player.incapacitated=fx.disabled
      if(combat.clip&&combat.combo){
        const poses:Pose[]=attacks[combat.clip].frames
        const start=poses.findIndex(p=>p.event==='hit_start')
        const end=poses.findIndex(p=>p.event==='hit_end')
        if(start>=0)player.swing={id:attackId,heavy:family(kit.main)==='melee_2h',reach:profiles[kit.main].reach,
          impact:Math.max(0,(combat.boundaries[start-1]??0)-combat.elapsedMs),
          recovery:end>=0&&combat.frame>=end}
      }
    }
    const alive = arena.vitals.health > 0
    if (combat.clip && arena.blade) sweep(combat.clip,combat.frame)
    focus.tick(ticker.deltaMS,arena.vitals.dummyHealth>0)
    const beforeGuard=stamina.value
    arena.enemies.autoSpawn=store.getState().autoSpawn
    arena.step(ticker.deltaMS,player,app.screen.width/(2*scale),-groundY/scale)
    resonance.draw(app.screen.width,groundY,scale)
    if(!arena.vitals.dummyHealth||!arena.enemies.dummy)focus.clear()
    if(arena.vitals.health)stamina.tick(ticker.deltaMS,moving,staminaAction||stamina.value<beforeGuard)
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
    if(!arena.vitals.health)quote.clear()
    const message=quote.sample()
    label.visible=!!message
    if(message){
      label.text=message.text
      label.style.fill=message.color
      label.alpha=message.alpha
      label.scale.set(scale)
      label.position.set(Math.round(actor.x),Math.max(14*scale,actor.y-(100+message.rise)*scale))
    }
    scene.render(arena,player,app.screen.width,groundY,scale,ticker.deltaMS,store.getState().debug)
  })
  app.start()
}
