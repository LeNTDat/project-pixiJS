import melee from '../assets/characters/combat/melee.json'
import ranged from '../assets/characters/combat/ranged.json'
import magic from '../assets/characters/combat/magic.json'

export const weapons = {
  melee_1h: 'One-handed', melee_2h: 'Two-handed', bow: 'Bow',
  crossbow: 'Crossbow', wand: 'Wand', staff: 'Staff',
}
export type Weapon = keyof typeof weapons
export type Equipment = {
  enabled: boolean
  main: Weapon
  off: 'none' | 'shield' | 'spellbook'
  motion: 'slash' | 'smash' | 'swing'
}
export function freeHand(main: Weapon) {
  return main === 'melee_1h' || main === 'wand'
}

export const carry = {
  melee_1h: 'slash', melee_2h: 'heavy', bow: 'bow_draw', crossbow: 'crossbow_fire',
  wand: 'wand_cast', staff: 'staff_carry',
} as const

export const clips = { ...melee, ...ranged, ...magic }
type Clip = keyof typeof clips
export type Pose = {
  ms: number
  main: number[]
  off: number[]
  shoulder: number[]
  behind?: boolean
  impact?: number[]
  projectile?: number[]
  spell?: number[]
  event?: string
}
export type CombatEvent = {
  type: string
  weapon: Weapon
  clip: Clip
  frame: number
  origin: number[]
}

// Frame entry drives effects. The final frame's exit ends the entire action.
export function createCombat(emit: (event: CombatEvent) => void) {
  let active: Clip | null = null
  let frame = 0
  let elapsed = 0
  let loaded = true
  function event(type: string, pose: Pose) {
    if (!active) return
    if (type === 'reload_complete') loaded = true
    emit({ type, weapon: clips[active].profile as Weapon, clip: active, frame: frame + 1,
      origin: pose.projectile ?? pose.spell ?? pose.impact ?? pose.main })
  }
  function enter(clip: Clip, index = 0) {
    active = clip
    frame = index
    const pose: Pose = clips[clip].frames[index]
    if (pose.event) event(pose.event, pose)
  }
  function finish() {
    if (!active) return
    const clip = active
    event('attack_end', clips[clip].frames[frame])
    active = null
    elapsed = 0
  }
  return {
    get clip() { return active },
    get frame() { return frame },
    press({ main, motion }: Equipment) {
      if (active || (main === 'crossbow' && !loaded)) return
      if (main === 'crossbow') loaded = false
      enter(main === 'melee_1h' ? motion : main === 'staff' ? 'staff_cast' : carry[main])
    },
    release(cancel = false) {
      if (active !== 'bow_draw' && active !== 'bow_aim') return
      if (cancel || active === 'bow_draw') return finish()
      elapsed = 0
      enter('bow_release')
    },
    advance(ms: number) {
      if (!active || active === 'bow_aim') return
      elapsed += ms
      while (active) {
        const sequence: Pose[] = clips[active].frames
        if (elapsed < sequence[frame].ms) break
        elapsed -= sequence[frame].ms
        if (frame + 1 < sequence.length) enter(active, frame + 1)
        else if (active === 'bow_draw') {
          enter('bow_aim')
          elapsed = 0
          break
        } else if (active === 'crossbow_fire') enter('crossbow_reload')
        else finish()
      }
    },
  }
}
