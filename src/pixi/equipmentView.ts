import hips from '../assets/characters/combat/hips.json'
import actions from '../assets/characters/combat/actions.json'
import { Container, Sprite, Texture } from 'pixi.js'
import shoulders from '../assets/characters/combat/shoulders.json'
import { carry, clips, freeHand, type Equipment, type Guard, type Pose } from './combat'

type Movement = keyof typeof shoulders
type Action = keyof typeof clips

export function createEquipmentView(textures: Record<string, Texture>) {
  const root = new Container()
  root.pivot.set(50, 95)
  const trail = new Sprite()
  const far = new Sprite()
  const legs = new Sprite()
  const body = new Sprite()
  const off = new Sprite()
  const near = new Sprite()
  const weapon = new Sprite()
  off.anchor.set(0.5)
  // Only the weapon can cross the body plane. The off hand stays behind it.
  root.addChild(trail, off, far, legs, body, near, weapon)
  function show(sprite: Sprite, name: string, index: number, x = 0, y = 0) {
    sprite.texture = textures[name + '/' + index]
    sprite.position.set(x, y)
  }
  // The same pelvis offset applies to both hand attachments and event origins.
  function offset(action: Action, index: number, motion: Movement, step: number) {
    if (motion === 'idle' || motion === 'turn_left' || motion === 'turn_right' ||
        action === 'staff_carry' || action === 'staff_rest') return [0, 0]
    const [x, y] = hips[motion][step]
    const [u, v] = hips[action][index]
    return [x - u, y - v]
  }

  function drawRoll(equip: Equipment, frame: number) {
    const pose = actions.roll.frames[frame]
    far.visible = near.visible = trail.visible = legs.visible = false
    body.scale.x = 1
    show(body, 'roll', frame)
    weapon.visible = equip.enabled
    off.visible = equip.enabled && freeHand(equip.main) && equip.off !== 'none'
    if (!equip.enabled) return
    const clip = carry[equip.main]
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
    if (off.visible) {
      // Grip the lower edge during the hand plant.
      off.pivot.y = Math.max(0, pose.off[1] + 14 - 95)
      show(off, equip.off, 0, pose.off[0], pose.off[1])
    }
  }

  function draw(equip: Equipment, action: Action | null, index: number,
                motion: Movement, step: number, facing: number, block: Guard | null, blockFrame: number) {
    weapon.visible = true
    weapon.pivot.set(0)
    weapon.angle = 0
    off.pivot.set(0)
    legs.visible = !!action && motion !== 'idle' && !motion.startsWith('turn_')
    const resting = !action && equip.main === 'staff' && motion === 'idle'
    const clip = action ?? (resting ? 'staff_rest' : carry[equip.main])
    const pose: Pose = clips[clip].frames[index]
    let dx = 0
    let dy = 0
    far.visible = near.visible = !action
    const turn = motion.startsWith('turn_') && !action
    const left = turn ? (motion === 'turn_left' ? step === 2 : step === 0) : facing < 0
    const guard = freeHand(equip.main)
    trail.visible = action === 'heavy' && !!textures['heavy_trail/' + index]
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
      // Turn frames have baked facing. Cancel the parent mirror for the body only.
      // Match the braced guard pose at both ends of an attack.
      const braced = guard && motion === 'idle'
      if (block) show(far, block, blockFrame, braced ? 0 : dx, braced ? 0 : dy)
      else show(far, clip + '_far', 0, braced ? 0 : dx, braced ? 0 : dy)
      show(near, clip + '_near', 0, dx, dy)
    }
    if (trail.visible) show(trail, 'heavy_trail', index, dx, dy)
    body.scale.x = turn && left ? -1 : 1
    if (body.scale.x < 0) body.x = 100
    off.visible = guard && equip.off !== 'none'
    if (off.visible) {
      const arm = action ? body : far
      const grip = block ? actions[block].frames[blockFrame].off : pose.off
      show(off, equip.off, 0, grip[0] + arm.x, grip[1] + arm.y)
    }
    show(weapon, clip + '_gear', index, dx, dy)
    const depth = pose.behind ? root.getChildIndex(far) + 1 : root.children.length - 1
    if (root.getChildIndex(weapon) !== depth) root.setChildIndex(weapon, depth)
    return left ? -1 : 1
  }
  return { root, draw, drawRoll, offset }
}
