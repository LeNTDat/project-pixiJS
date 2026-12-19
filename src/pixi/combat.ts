import knives from '../assets/knives/rig.json' with {type:'json'}
import sword from '../assets/greatsword/rig.json' with {type:'json'}
import motions from '../assets/characters/combat/arsenal.json' with { type:'json' }
import { duration, family, profiles, type Weapon, type guards } from './arsenal.ts'
export type { Weapon }
import comboClips from '../assets/characters/combat/combo.json' with { type: 'json' }
import actions from '../assets/characters/combat/actions.json' with { type: 'json' }
import { combos, type ComboStep, gameplayDefaults, type Gameplay } from './balance.ts'
import melee from '../assets/characters/combat/melee.json' with { type: 'json' }
import ranged from '../assets/characters/combat/ranged.json' with { type: 'json' }
import magic from '../assets/characters/combat/magic.json' with { type: 'json' }

export type Equipment = {
  standard?:{main?:string,off?:string,quiver?:string}
  sword?:string
  armor?:Record<string,string>
  layers?:Record<string,string>
  enabled: boolean
  main: Weapon
  off: 'none' | keyof typeof guards
  heavy?: 'heavy' | 'heavy_smash'
  motion: 'slash' | 'smash' | 'swing'
}
export function freeHand(main: Weapon) {
  return !profiles[main].twoHanded
}

export const carry = {
  melee_1h: 'slash', melee_2h: 'heavy', bow: 'bow_draw', crossbow: 'crossbow_fire',
  wand: 'wand_cast', staff: 'staff_carry',
} as const

// The reusable slash shares the original heavy frames and clip event names.
export const heavy_slash = melee.heavy
export const clips = { ...melee, ...knives.clips, ...sword.clips, ...comboClips, ...motions, ...ranged, ...magic }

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
  side?:string
  second?:number[]
  joints?:number[][]
  angle?:number
  ms: number
  main: number[]
  off: number[]
  secondary?:number[]
  shoulder: number[]
  behind?: boolean
  hip?: number[]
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
  final?:boolean,opening?:boolean,comboId?: number
  step?: ComboStep
  origin: number[]
}

// Frame entry drives effects. The final frame's exit ends the entire action.
export function createCombat(emit: (event: CombatEvent) => void, onPose?: (clip: Clip, index: number) => void, defend = () => false) {
  let weapon:Weapon='fist'
  let sequence: (typeof combos)[keyof typeof combos] | undefined
  let stepIndex = 0, comboId = 0
  let linking = false
  let active: Clip | null = null
  let frame = 0
  let elapsed = 0
  let wandPending = false
  let loaded = true
  let settings: Gameplay = gameplayDefaults
  let ends: number[] = []
  // Scale cumulative boundaries so the final frame ends exactly on the target.
  function start(clip: Exclude<Clip,keyof typeof knives.clips | keyof typeof sword.clips | keyof typeof comboClips | keyof typeof motions> | 'throw_star') {
    const frames: Pose[] = clips[clip].frames
    const total = frames.reduce((sum, pose) => sum + pose.ms, 0)
    const key = clip === 'slash' || clip === 'smash' || clip === 'swing' ? 'oneHanded' : clip
    const length = key==='throw_star'||key==='wand_cast' ? duration(weapon,settings)
      : key==='bow_aim'||key==='staff_rest'||key==='staff_carry' ? total : settings[key]
    let offset = 0
    ends = frames.map(pose => {
      offset += pose.ms
      return offset * length / total
    })
    wandPending = clip === 'wand_cast'
    enter(clip)
  }
  function startStep() {
    if (!sequence) return
    const { recovery: recoveryMs } = sequence
    const step = sequence.steps[stepIndex]
    const poses: Pose[] = clips[step.clip].frames
    const total=sequence.steps.reduce((sum,s)=>sum+s.ms,sequence.recovery as number)
    const speed=duration(weapon,settings)/total
    const last = stepIndex===sequence.steps.length-1
    const split = last ? poses.findIndex(p=>p.event==='hit_end') : poses.length
    const wind = poses.slice(0,split).reduce((n,p)=>n+p.ms,0)
    const recovery = poses.slice(split).reduce((n,p)=>n+p.ms,0)
    let sum = 0
    ends = poses.map((p,i)=>{
      if (i===split) sum=0
      sum+=p.ms
      return speed*(i<split ? step.ms*sum/wind : step.ms+recoveryMs*sum/recovery)
    })
    linking=false
    active=step.clip
    frame=0
    event('combo_step',poses[0])
    enter(step.clip)
  }
  function event(type: string, pose: Pose) {
    if (!active) return
    if (type === 'reload_complete') loaded = true
    if(type==='hit_end' && sequence && stepIndex+1<sequence.steps.length) linking=true
    emit({ type, final:!!sequence&&stepIndex===sequence.steps.length-1,opening:stepIndex===0, comboId:sequence ? comboId : undefined, step:sequence?.steps[stepIndex], weapon, clip: active, frame: frame + 1,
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
    sequence = undefined
    linking = false
    elapsed = 0
  }
  return {
    get combo() { return !!sequence },
    get canDefend() { return linking },
    cancel() { if (sequence) finish() },
    reset() { sequence=undefined; linking=wandPending=false; active = null; elapsed = frame = 0; loaded = true },
    get clip() { return active },
    get frame() { return frame },
    get elapsedMs(){return elapsed},
    get boundaries(){return ends as readonly number[]},
    press({ main, motion }: Equipment, gameplay = gameplayDefaults) {
      if (active || (main === 'crossbow' && !loaded)) return
      // Keep the same immutable settings for draw/release and fire/reload.
      settings = gameplay
      weapon=main
      const profile = Object.hasOwn(combos,main)?main as keyof typeof combos:undefined
      if (profile) {
        sequence=combos[profile]
        comboId++
        stepIndex=0
        startStep()
        return
      }
      if (main === 'crossbow') loaded = false
      start(main==='shuriken'?'throw_star':main === 'melee_1h' ? motion : main === 'staff' ? 'staff_cast' : carry[family(main)])
    },
    release(cancel = false) {
      if (active !== 'bow_draw' && active !== 'bow_aim') return
      if (cancel || active === 'bow_draw') return finish()
      elapsed = 0
      start('bow_release')
    },
    advance(ms: number,skipReload=false) {
      if (!active || active === 'bow_aim') return
      elapsed += ms
      if (wandPending && elapsed >= duration(weapon,settings) / 2) {
        wandPending = false
        // Resolve the actual pose at the crossing even if this tick skips it.
        frame = ends.findIndex(end => end > duration(weapon,settings) / 2)
        event('spell_release', clips.wand_cast.frames[frame])
      }
      while (active) {
        if (linking && defend()) return finish()
        const poses: Pose[] = clips[active].frames
        if (elapsed+1e-8 < ends[frame]) break
        if (frame + 1 < poses.length) enter(active, frame + 1)
        else if (sequence && stepIndex+1<sequence.steps.length) {
          elapsed-=ends[frame]
          stepIndex++
          startStep()
        }
        else if (active === 'bow_draw') {
          enter('bow_aim')
          elapsed = 0
          break
        } else if (active === 'crossbow_fire') {
          elapsed -= ends[frame]
          if(skipReload){loaded=true;finish()}else start('crossbow_reload')
        } else finish()
      }
    },
  }
}
