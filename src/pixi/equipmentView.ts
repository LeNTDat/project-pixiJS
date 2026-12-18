import { family } from './arsenal'
import { attachment } from './attachment'
import { rigAngle, rotate } from './aim'
import atlas from '../assets/characters/aim.json'
import hips from '../assets/characters/combat/hips.json'
import actions from '../assets/characters/combat/actions.json'
import { Container, Sprite, Texture, Rectangle } from 'pixi.js'
import shoulders from '../assets/characters/combat/shoulders.json'
import { carry, clips, freeHand, type Equipment, type Guard, type Pose } from './combat'

type Movement = keyof typeof shoulders
type Action = keyof typeof clips

export function createEquipmentView(textures: Record<string, Texture>) {
  const parts = new Map<number,Texture>()
  function part(action: Action, index: number, column: number) {
    const row = atlas[action as keyof typeof atlas]+index
    const id = row*4+column
    if (!parts.has(id)) parts.set(id,new Texture({source:textures.aim.source,
      frame:new Rectangle(id%8*100,Math.floor(id/8)*100,100,100)}))
    return parts.get(id)!
  }
  // Keep the authored wind-up and recovery relative to the release orientation.
  function rotation(action: Action,index: number,target: number[],dx: number,dy: number) {
    const poses: Pose[] = clips[action].frames
    const pose = poses[index]
    const release = poses.find(p=>p.event==='spell_release'||p.event==='projectile_release') ?? pose
    const tip = release.spell ?? release.projectile!
    const barrel = release.spell ? Math.atan2(tip[1]-release.main[1],tip[0]-release.main[0])
      : action==='crossbow_fire' ? Math.atan2(release.off[1]-release.main[1],release.off[0]-release.main[0]) : 0
    const aim = target.map((v,i)=>v-(i ? dy : dx)+release.shoulder[i]-pose.shoulder[i])
    return rigAngle(aim,release.shoulder,tip,barrel)
  }
  function pivot(sprite: Sprite, joint: number[], angle: number) {
    sprite.pivot.set(joint[0],joint[1])
    sprite.x += joint[0]
    sprite.y += joint[1]
    sprite.rotation = angle
  }
  function resetArms() {
    for (const sprite of [near,far,weapon,off]) {
      sprite.rotation = 0
      sprite.pivot.set(0)
    }
  }
  const root = new Container()
  root.pivot.set(50, 95)
  const trail = new Sprite()
  const far = new Sprite()
  const legs = new Sprite()
  const body = new Sprite()
  const off = new Sprite()
  const near = new Sprite()
  const weapon = new Sprite()
  const glove=new Sprite()
  function attach(equip:Equipment,pose:Pose,dx:number,dy:number,angle=0) {
    const id=equip.main
    glove.visible=id==='cestus'
    if(glove.visible) {
      show(glove,id,0,pose.off[0]+dx,pose.off[1]+dy)
      glove.pivot.set(32,50)
    }
    if(id==='fist'){weapon.visible=false;return}
    const a=attachment(id,pose)
    if(!a.anchor)return
    const grip=rotate(pose.main,pose.shoulder,angle)
    show(weapon,id,0,grip[0]+dx,grip[1]+dy)
    weapon.pivot.set(a.anchor[0],a.anchor[1])
    weapon.rotation=a.angle+angle
  }
  off.anchor.set(0.5)
  // Only the weapon can cross the body plane. The off hand stays behind it.
  root.addChild(trail, off, far, glove, legs, body, near, weapon)
  function show(sprite: Sprite, name: string, index: number, x = 0, y = 0) {
    sprite.texture = textures[name + '/' + index]
    sprite.position.set(x, y)
  }
  // The same pelvis offset applies to both hand attachments and event origins.
  function offset(action: Action, index: number, motion: Movement, step: number) {
    if (motion === 'idle' || motion === 'turn_left' || motion === 'turn_right' ||
        action === 'staff_carry' || action === 'staff_rest') return [0, 0]
    const [x, y] = hips[motion][step]
    const pose:Pose=clips[action].frames[index]
    const [u,v] = pose.hip ?? hips[action as keyof typeof hips][index]
    return [x - u, y - v]
  }

  function drawRoll(equip: Equipment, frame: number) {
    resetArms()
    const pose = actions.roll.frames[frame]
    far.visible = near.visible = trail.visible = legs.visible = false
    body.scale.set(1)
    show(body, 'roll', frame)
    weapon.visible = equip.enabled
    off.visible = freeHand(equip.main) && equip.off !== 'none'
    if (!equip.enabled && !off.visible) return
    const clip = carry[family(equip.main)]
    if (clip === 'slash' || clip === 'wand_cast') {
      const [px, py] = clips[clip].frames[0].main
      weapon.pivot.set(px, py)
      // Lead the tucked wrist on the plant to keep the blade clear of the ground.
      weapon.angle = [22, 25, 40, 160, 215, 267, 348, 360][frame]
      show(weapon, clip + '_gear', 0, pose.main[0], pose.main[1])
      root.setChildIndex(weapon, root.children.length - 1)
    } else {
      // Both hands tuck together. Carry the bare weapon along the spine.
      const name = (`stow_${clip}`) as const
      const [px, py, x, y, angle] = hips[name][frame]
      weapon.pivot.set(px, py)
      weapon.angle = angle
      show(weapon, name, 0, x, y)
      root.setChildIndex(weapon, 1)
    }
    const local=attachment(equip.main,clips[clip].frames[0])
    if(local.anchor) {
      show(weapon,clip==='heavy'?'stowed_'+equip.main:equip.main,0,weapon.x,weapon.y)
      weapon.pivot.set(local.anchor[0],local.anchor[1])
      weapon.rotation+=local.angle
      const dy=Math.sin(weapon.rotation)
      const len=Math.hypot(local.tip[0]-clips[clip].frames[0].main[0],local.tip[1]-clips[clip].frames[0].main[1])
      if(clip==='heavy') weapon.y=Math.min(weapon.y,92-Math.max(len*dy,-15*dy))
      else if(len*dy>92-weapon.y) {
        const limit=Math.asin(Math.max(-1,(92-weapon.y)/len))
        weapon.rotation=Math.cos(weapon.rotation)<0?Math.PI-limit:limit
      }
    }
    weapon.visible=equip.enabled && equip.main!=='fist'
    glove.visible=equip.main==='cestus'
    if(glove.visible){show(glove,'cestus',0,pose.off[0],pose.off[1]);glove.pivot.set(32,50)}
    if (off.visible) {
      // Grip the lower edge during the hand plant.
      off.pivot.y = Math.max(0, pose.off[1] + (equip.off==='big_shield'?20:14) - 95)
      show(off, equip.off, 0, pose.off[0], pose.off[1])
    }
  }

  function draw(equip: Equipment, action: Action | null, index: number,
                motion: Movement, step: number, facing: number, block: Guard | null, blockFrame: number, target?: number[], shieldAngle = 0) {
    resetArms()
    weapon.visible = equip.enabled
    weapon.pivot.set(0)
    weapon.angle = 0
    off.pivot.set(0)
    legs.visible = !!action && motion !== 'idle' && !motion.startsWith('turn_')
    const resting = !action && equip.main === 'staff' && motion === 'idle'
    const clip = action ?? (resting ? 'staff_rest' : carry[family(equip.main)])
    const pose: Pose = clips[clip].frames[index]
    let dx = 0
    let dy = 0
    far.visible = near.visible = !action
    const guard = freeHand(equip.main)
    const wake = action + '_trail'
    trail.visible = (equip.main==='melee_1h'||equip.main==='melee_2h') && !!textures[wake+'/'+index]
    if (action && legs.visible) {
      ;[dx, dy] = offset(action, index, motion, step)
      show(legs, 'legs_' + motion, step)
      show(body, 'upper_' + clip, index, dx, dy)
    } else if (action) {
      show(body, clip, index)
    } else {
      const [x, y] = shoulders[motion][step]
      if (!resting) {
        dx = x - pose.shoulder[0]
        dy = y + 2 - pose.shoulder[1]
      }
      show(body, 'core_' + motion, step)
      // Match the braced guard pose at both ends of an attack.
      const braced = guard && motion === 'idle'
      if (block) show(far, block, blockFrame, braced ? 0 : dx, braced ? 0 : dy)
      else show(far, clip + '_far', 0, braced ? 0 : dx, braced ? 0 : dy)
      show(near, clip + '_near', 0, dx, dy)
    }
    if (trail.visible) show(trail, wake, index, dx, dy)
    body.scale.set(1)
    off.visible = guard && equip.off !== 'none'
    if (off.visible) {
      const arm = action ? body : far
      const grip = block ? actions[block].frames[blockFrame].off : pose.off
      show(off, equip.off, 0, grip[0] + arm.x, grip[1] + arm.y)
    }
    if(equip.off==='orb') off.y+=Math.round(2*Math.sin(performance.now()/235))-9
    const custom=attachment(equip.main,pose).anchor || equip.main==='fist'
    if(!custom)show(weapon, clip + '_gear', index, dx, dy)
    let aim=0
    if (action && target && Object.hasOwn(atlas,action)) {
      const angle = rotation(action,index,target,dx,dy)
      body.texture = part(action,index,legs.visible ? 2 : 1)
      near.visible = far.visible = true
      near.texture = part(action,index,3)
      far.texture = part(action,index,0)
      near.position.set(dx,dy)
      far.position.set(dx,dy)
      pivot(near,pose.shoulder,angle)
      aim=angle
      if(!custom)pivot(weapon,pose.shoulder,angle)
      if (action!=='wand_cast') pivot(far,pose.shoulder,angle)
    }
    attach(equip,pose,dx,dy,aim)
    if(action==='throw_star' && index>=3) weapon.visible=false
    if (block && (equip.off==='shield'||equip.off==='big_shield')) {
      if(equip.off==='big_shield' && motion==='idle'){
        body.scale.y=.94
        body.y=95*(1-body.scale.y)
        near.y+=3
        far.y+=3
        weapon.y+=3
      }
      const joint = [50,39]
      const grip = actions[block].frames[blockFrame].off
      const angle = shieldAngle-Math.atan2(grip[1]-joint[1],grip[0]-joint[0])
      const [x,y] = rotate(grip,joint,angle)
      off.position.set(far.x+x,far.y+y)
      off.rotation = shieldAngle
      pivot(far,joint,angle)
    }
    const depth = pose.behind ? root.getChildIndex(far) + 1 : root.children.length - 1
    if (root.getChildIndex(weapon) !== depth) root.setChildIndex(weapon, depth)
    return facing
  }
  return { root, off, draw, drawRoll, offset, rotation, dispose:()=>parts.forEach(t=>t.destroy(false)) }
}
