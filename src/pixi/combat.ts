import manual from '../assets/manual-combo/rig.json' with {type:'json'}
import knives from '../assets/knives/rig.json' with {type:'json'}
import sword from '../assets/greatsword/rig.json' with {type:'json'}
import motions from '../assets/characters/combat/arsenal.json' with { type:'json' }
import { duration, family, profiles, type Weapon, type guards } from './arsenal.ts'
export type { Weapon }
import comboClips from '../assets/characters/combat/combo.json' with { type: 'json' }
import actions from '../assets/characters/combat/actions.json' with { type: 'json' }
import { comboTiming, combos, type ComboStep, gameplayDefaults, type Gameplay } from './balance.ts'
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
export const clips = { ...melee, ...manual.clips, ...knives.clips, ...sword.clips, ...comboClips, ...motions, ...ranged, ...magic }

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
  ground?:boolean
  land?:boolean
  stance?:number[]
  ms: number
  main: number[]
  off: number[]
  secondary?:number[]
  shoulder: number[]
  behind?: boolean
  hip?: number[]
  hitMain?:number[]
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
  comboStep?:number
  hits?:number
  lanes?:number
  origin: number[]
}

// Frame entry drives effects. The final frame's exit ends the entire action.
export function createCombat(emit: (event: CombatEvent) => void, onPose?: (clip: Clip, index: number) => void, defend = () => false, grounded = () => true, clock = () => performance.now()) {
  let weapon:Weapon='fist'
  let sequence: (typeof combos)[keyof typeof combos] | undefined
  let stepIndex = 0, segment = 0, comboId = 0
  let nextStep=0, deadline=0
  let bufferFrom=Infinity
  let linking = false
  let queuedReturn:Clip|undefined
  let returning=false
  let ready:ComboStep['ready']
  let holding=false
  let readyAt:number|undefined
  let active: Clip | null = null
  let frame = 0
  let elapsed = 0
  let wandPending = false
  let loaded = true
  let settings: Gameplay = gameplayDefaults
  let ends: number[] = []
  // Scale cumulative boundaries so the final frame ends exactly on the target.
  function start(clip: Exclude<Clip,keyof typeof manual.clips | keyof typeof knives.clips | keyof typeof sword.clips | keyof typeof comboClips | keyof typeof motions> | 'throw_star') {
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
  function startStep(first=true) {
    if (!sequence) return
    const step=sequence.steps[stepIndex],clip=step.clips[segment]
    const poses:Pose[]=clips[clip].frames
    const speed=duration(weapon,settings)/duration(weapon,gameplayDefaults)
    const length=step.ms*speed/step.clips.length
    const total=poses.reduce((sum,p)=>sum+p.ms,0)
    const lastSegment=segment===step.clips.length-1
    let sum=0
    ends=poses.map(p=>(sum+=p.ms)*length/total)
    const endIndex=poses.findLastIndex(p=>p.event==='hit_end')
    const startIndex=poses.findLastIndex(p=>p.event==='hit_start')
    if((clip==='lunge'||step.shockwave)&&startIndex>0){
      const split=ends[startIndex-1],prep=Math.min(step.shockwave?.impactMs??200,length*.85)
      ends=ends.map(t=>t<=split?t*prep/split:prep+(t-split)*(length-prep)/(length-split))
    }
    const end=ends[endIndex-1]??length
    const start=ends[startIndex-1]??0
    bufferFrom=lastSegment?start+(end-start)*comboTiming.lateActiveFraction:Infinity
    if(lastSegment&&step.recovery){
      // Distribute the penalty after contact over the authored bracing poses.
      ends=ends.map((t,i)=>t+step.recovery*Math.max(0,i-startIndex)/(poses.length-1-startIndex))
    }
    if(lastSegment&&step.linkDelay)ends[ends.length-1]+=step.linkDelay
    linking=false
    readyAt=undefined
    active=clip;frame=0
    if(first)event('combo_step',poses[0])
    enter(clip)
  }
  function event(type: string, pose: Pose) {
    if (!active) return
    if (type === 'reload_complete') loaded = true
    const step=sequence?.steps[stepIndex]
    const last=!step||segment===step.clips.length-1
    if(type==='hit_end'&&step&&last&&!step.recovery)linking=true
    emit({type,final:!!step&&stepIndex===sequence!.steps.length-1&&last,opening:!!step&&stepIndex===0&&segment===0,
      comboId:step?comboId:undefined,comboStep:step?stepIndex+1:undefined,
      hits:step?.contacts,lanes:step?step.contacts/step.clips.length:undefined,
      step,weapon,clip:active,frame:frame+1,origin:pose.projectile??pose.spell??pose.impact??pose.main})
  }
  function enter(clip: Clip, index = 0) {
    active = clip
    frame = index
    const pose: Pose = clips[clip].frames[index]
    if(sequence?.steps[stepIndex].ready&&index===clips[clip].frames.length-1)readyAt=clock()
    if(pose.ground)event('ground_impact',pose)
    if (pose.event && !(clip === 'wand_cast' && pose.event === 'spell_release')) event(pose.event, pose)
    onPose?.(clip, index)
  }
  function finish(interrupted=false) {
    if (!active) return
    const clip = active
    if(sequence){
      nextStep=interrupted||stepIndex===sequence.steps.length-1?0:stepIndex+1
      ready=nextStep?sequence.steps[stepIndex].ready:undefined
      deadline=nextStep?(ready?readyAt??clock():clock())+(ready?.duration??comboTiming.resetMs):0
    }
    queuedReturn=interrupted?undefined:sequence?.steps[stepIndex].returnClip
    event(returning?'return_end':'attack_end', clips[clip].frames[frame])
    returning=false
    active = null
    sequence = undefined
    linking = false
    elapsed = 0
  }
  function settle(){
    if(active||!queuedReturn)return
    if(ready&&clock()<deadline){
      holding=true
      const pose=ready.clip
      ready=undefined
      elapsed=0
      ends=[]
      enter(pose)
      return
    }
    ready=undefined
    const clip=queuedReturn
    queuedReturn=undefined
    nextStep=deadline=0
    returning=true
    let sum=0
    ends=clips[clip].frames.map(p=>sum+=p.ms)
    elapsed=0
    enter(clip)
  }
  return {
    settle,
    get hasReturn(){return !!queuedReturn},
    get mustReturn(){return !!queuedReturn&&!nextStep},
    get ready(){return holding&&clock()<deadline},
    get returning(){return returning},
    get combo() { return !!sequence },
    get canDefend() { return linking||holding },
    get canBuffer(){
      if(holding)return clock()<deadline
      if(weapon==='great_hammer'&&(returning||stepIndex===1))return false
      return returning?elapsed>=ends[ends.length-1]-120:!!sequence&&elapsed>=bufferFrom
    },
    get segmentIndex(){return segment},
    get currentStep(){return sequence?.steps[stepIndex]},
    nextComboStep(main:Weapon){return main===weapon&&clock()<deadline?nextStep:0},
    clearChain(){nextStep=deadline=0;if(!holding)queuedReturn=undefined;ready=undefined},
    cancel() {
      if(holding){holding=false;active=null;queuedReturn=undefined;nextStep=deadline=0}
      else if(sequence||returning)finish(true)
      else nextStep=deadline=0
    },
    reset() { nextStep=deadline=0;sequence=queuedReturn=ready=undefined;returning=holding=false; linking=wandPending=false; active = null; elapsed = frame = 0; loaded = true },
    get clip() { return active },
    get frame() { return frame },
    get elapsedMs(){return elapsed},
    get boundaries(){return ends as readonly number[]},
    press({ main, motion }: Equipment, gameplay = gameplayDefaults, finisher=false) {
      if ((active&&!holding) || (holding&&(main!==weapon||clock()>=deadline)) || (main === 'crossbow' && !loaded)) return
      holding=false
      active=null
      ready=undefined
      elapsed=0
      // Keep the same immutable settings for draw/release and fire/reload.
      queuedReturn=undefined
      settings = gameplay
      const index=finisher&&Object.hasOwn(combos,main)?combos[main as keyof typeof combos].steps.length-1:
        main===weapon&&clock()<deadline?nextStep:0
      weapon=main
      const profile = Object.hasOwn(combos,main)?main as keyof typeof combos:undefined
      if (profile) {
        sequence=combos[profile]
        if(!index||finisher)comboId++
        stepIndex=index;segment=0
        nextStep=deadline=0
        startStep()
        return true
      }
      nextStep=deadline=0
      if (main === 'crossbow') loaded = false
      start(main==='shuriken'?'throw_star':main === 'melee_1h' ? motion : main === 'staff' ? 'staff_cast' : carry[family(main)])
      return true
    },
    release(cancel = false) {
      if (active !== 'bow_draw' && active !== 'bow_aim') return
      if (cancel || active === 'bow_draw') return finish()
      elapsed = 0
      start('bow_release')
    },
    advance(ms: number,skipReload=false) {
      if(holding){
        if(clock()>=deadline){
          holding=false
          active=null
          settle()
        }
        return
      }
      if (!active || active === 'bow_aim') return
      elapsed += ms
      if (wandPending && elapsed >= duration(weapon,settings) / 2) {
        wandPending = false
        // Resolve the actual pose at the crossing even if this tick skips it.
        frame = ends.findIndex(end => end > duration(weapon,settings) / 2)
        event('spell_release', clips.wand_cast.frames[frame])
      }
      while (active) {
        if (linking && defend()) return finish(true)
        const poses: Pose[] = clips[active].frames
        if (elapsed+1e-8 < ends[frame]) break
        if(frame+1<poses.length){
          if((poses[frame+1].ground||poses[frame+1].land)&&!grounded()){
            elapsed=ends[frame]
            break
          }
          enter(active,frame+1)
        }else if(sequence&&segment+1<sequence.steps[stepIndex].clips.length){
          elapsed-=ends[frame]
          segment++
          startStep(false)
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
