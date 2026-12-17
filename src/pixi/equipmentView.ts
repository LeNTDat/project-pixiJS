import { Container, Sprite, Texture } from 'pixi.js'
import shoulders from '../assets/characters/combat/shoulders.json'
import { carry, clips, freeHand, type Equipment, type Pose } from './combat'

type Movement = keyof typeof shoulders
type Action = keyof typeof clips

export function createEquipmentView(textures: Record<string, Texture>) {
  const root = new Container()
  root.pivot.set(50, 95)
  const far = new Sprite()
  const body = new Sprite()
  const off = new Sprite()
  const near = new Sprite()
  const weapon = new Sprite()
  off.anchor.set(0.5)
  // Only the weapon can cross the body plane. The off hand stays behind it.
  root.addChild(off, far, body, near, weapon)
  function show(sprite: Sprite, name: string, index: number, x = 0, y = 0) {
    sprite.texture = textures[name + '/' + index]
    sprite.position.set(x, y)
  }
  function draw(equip: Equipment, action: Action | null, index: number,
                motion: Movement, step: number, facing: number) {
    const resting = !action && equip.main === 'staff' && motion === 'idle'
    const clip = action ?? (resting ? 'staff_rest' : carry[equip.main])
    const pose: Pose = clips[clip].frames[index]
    let dx = 0
    let dy = 0
    far.visible = near.visible = !action
    const turn = motion.startsWith('turn_') && !action
    const left = turn ? (motion === 'turn_left' ? step === 2 : step === 0) : facing < 0
    const guard = freeHand(equip.main)
    if (action) {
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
      show(far, clip + '_far', 0, braced ? 0 : dx, braced ? 0 : dy)
      show(near, clip + '_near', 0, dx, dy)
    }
    body.scale.x = turn && left ? -1 : 1
    body.x = body.scale.x < 0 ? 100 : 0
    off.visible = guard && equip.off !== 'none'
    if (off.visible) {
      const arm = action ? body : far
      show(off, equip.off, 0, pose.off[0] + arm.x, pose.off[1] + arm.y)
    }
    show(weapon, clip + '_gear', index, dx, dy)
    const depth = pose.behind ? root.getChildIndex(far) + 1 : root.children.length - 1
    if (root.getChildIndex(weapon) !== depth) root.setChildIndex(weapon, depth)
    return left ? -1 : 1
  }
  return { root, draw }
}
