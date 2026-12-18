import actions from '../assets/characters/combat/actions.json'
import { gameplayDefaults, type Gameplay } from './balance'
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
  heavy?: 'heavy' | 'heavy_smash'
  motion: 'slash' | 'smash' | 'swing'
}
export function freeHand(main: Weapon) {
  return main === 'melee_1h' || main === 'wand'
}

export const carry = {
  melee_1h: 'slash', melee_2h: 'heavy', bow: 'bow_draw', crossbow: 'crossbow_fire',
  wand: 'wand_cast', staff: 'staff_carry',
} as const

// The reusable slash shares the original heavy frames and clip event names.
export const heavy_slash = melee.heavy
export const clips = { ...melee, ...ranged, ...magic }

export type Guard = 'block_start' | 'block_hold' | 'block_end'
export function createGuard() {
  let phase: Guard | null = null
  let frame = 0
  let elapsed = 0
  function enter(next: Guard | null, index = 0) {
    phase = next
    frame = index
    elapsed = 0
  }
  return {
    get phase() { return phase },
    get frame() { return frame },
    press() {
      if (!phase) enter('block_start')
    },
    release() {
      if (phase === 'block_start') enter('block_end', actions.block_end.frames.length - 1 - frame)
      else if (phase === 'block_hold') enter('block_end')
    },
    clear() { enter(null) },
    advance(ms: number) {
      if (!phase || phase === 'block_hold') return
      elapsed += ms
      const frames = actions[phase].frames
      while (elapsed >= frames[frame].ms) {
        elapsed -= frames[frame].ms
        if (++frame === frames.length) {
          enter(phase === 'block_start' ? 'block_hold' : null)
          break
        }
      }
    },
  }
}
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
export function createCombat(emit: (event: CombatEvent) => void, onPose?: (clip: Clip, index: number) => void) {
  let active: Clip | null = null
  let frame = 0
  let elapsed = 0
  let wandPending = false
  let loaded = true
  let settings: Gameplay = gameplayDefaults
  let ends: number[] = []
  // Scale cumulative boundaries so the final frame ends exactly on the target.
  function start(clip: Clip) {
    const frames: Pose[] = clips[clip].frames
    const total = frames.reduce((sum, pose) => sum + pose.ms, 0)
    const key = clip === 'slash' || clip === 'smash' || clip === 'swing' ? 'oneHanded' : clip
    const duration = key === 'bow_aim' || key === 'staff_rest' || key === 'staff_carry'
      ? total : settings[key]
    let offset = 0
    ends = frames.map(pose => {
      offset += pose.ms
      return offset * duration / total
    })
    wandPending = clip === 'wand_cast'
    enter(clip)
  }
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
    if (pose.event && !(clip === 'wand_cast' && pose.event === 'spell_release')) event(pose.event, pose)
    onPose?.(clip, index)
  }
  function finish() {
    if (!active) return
    const clip = active
    event('attack_end', clips[clip].frames[frame])
    active = null
    elapsed = 0
  }
  return {
    reset() { active = null; elapsed = frame = 0; loaded = true },
    get clip() { return active },
    get frame() { return frame },
    press({ main, motion }: Equipment, gameplay = gameplayDefaults) {
      if (active || (main === 'crossbow' && !loaded)) return
      // Keep the same immutable settings for draw/release and fire/reload.
      settings = gameplay
      if (main === 'crossbow') loaded = false
      start(main === 'melee_1h' ? motion : main === 'staff' ? 'staff_cast' : carry[main])
    },
    release(cancel = false) {
      if (active !== 'bow_draw' && active !== 'bow_aim') return
      if (cancel || active === 'bow_draw') return finish()
      elapsed = 0
      start('bow_release')
    },
    advance(ms: number) {
      if (!active || active === 'bow_aim') return
      elapsed += ms
      if (wandPending && elapsed >= settings.wand_cast / 2) {
        wandPending = false
        // Resolve the actual pose at the crossing even if this tick skips it.
        frame = ends.findIndex(end => end > settings.wand_cast / 2)
        event('spell_release', clips.wand_cast.frames[frame])
      }
      while (active) {
        const sequence: Pose[] = clips[active].frames
        if (elapsed < ends[frame]) break
        if (frame + 1 < sequence.length) enter(active, frame + 1)
        else if (active === 'bow_draw') {
          enter('bow_aim')
          elapsed = 0
          break
        } else if (active === 'crossbow_fire') {
          elapsed -= ends[frame]
          start('crossbow_reload')
        } else finish()
      }
    },
  }
}
