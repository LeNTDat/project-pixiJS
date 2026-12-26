// Speeds are unscaled pixels per second. Combat values are whole clip durations in ms.
export const actionMovement = {
  melee_1h: 0.85, melee_2h: 0.55, bow: 0.65, crossbow: 0.60, wand: 0.90, staff: 0.60, block: 0.70,
}
export const roll = { distance: 90, cooldownMs: 300 }
export const staminaDefaults={
  stMax:100,stIdle:15,stWalk:10,stDelay:750,stRun:8,stRoll:20,
  stLight:5,stMelee:10,stHeavy:20,stPole:14,stBow:8,stCrossbow:10,stThrow:5,stGuard:.5
}
export const gameplayDefaults = {
  ...staminaDefaults,
  facingZone: 3, shieldArc: 120,
  ...actionMovement, timedBlockMs: 150, timedCooldownMs: 500,
  walk: 60, run: 150, airWalk: 60, airRun: 150,
  oneHanded: 480, greatSword:1300, heavy: 950, wand_cast: 480, staff_cast: 850,
  bow_draw: 450, bow_release: 250, crossbow_fire: 220, crossbow_reload: 850,
}
export type Gameplay = typeof gameplayDefaults
export function validGameplayValue(key: keyof Gameplay, value: number) {
  if(Object.hasOwn(staminaDefaults,key))return Number.isFinite(value)&&(key==='stMax'||key==='stGuard'?value>0:value>=0)
  if (key==='shieldArc') return Number.isInteger(value) && value>0 && value<=180
  if (key==='facingZone') return Number.isFinite(value) && value>=0
  return Object.hasOwn(actionMovement, key)
    ? Number.isFinite(value) && value >= 0 && value <= 1
    : Number.isSafeInteger(value) && value > 0
}

export const projectileSpeeds = { arrow: 420, bolt: 600, wand: 320, staff: 250 } as const

export const ballistics={bow:{speed:projectileSpeeds.arrow,gravity:350},crossbow:{speed:projectileSpeeds.bolt,gravity:250}}

export const knockback = {
  base:{slash:5,swing:8,smash:12,heavy:18,heavy_smash:28,bow:4,crossbow:10,wand:3,staff:15},
  perAttribute:.5, resistance:1.5, guardMultiplier:.5, durationMs:180,
}

// Existing duration controls remain the reference for attack-speed scaling.
export const knifeBalance={reach:.85,speed:1.35,pairedMs:940}
export const comboTiming={resetMs:600,lateActiveFraction:.5,groundRecovery:240,slamRecovery:420}
export const heavyHop={heightFactor:.25}
export const impaleShockwave={radius:22, height:8, impactMs:550, damageScale:1}
type Motion = keyof typeof import('../assets/manual-combo/rig.json')['clips']
 | keyof typeof import('../assets/knives/rig.json')['clips']
 | keyof typeof import('../assets/characters/combat/arsenal.json')
 | 'sword_return'|'sword_finish'|'sword_cut'|'smash'|'swing'
export type ComboStep={
 clip:Motion; clips:Motion[]; motion:'slash'|'swing'|'smash'|'heavy'|'heavy_smash';
 ms:number; damage:number; push:number; resource:number; contacts:number; recovery:number; returnClip?:Motion; linkDelay?:number; ready?:{clip:Motion; duration:number}; shockwave?:typeof impaleShockwave
}
type Recipe=[Motion|Motion[],ComboStep['motion'],number,number?,number?]
function manual(total:number,recipes:Recipe[]){
 const weights=[1,1.1,1.3],resources=[.3,.33,.37]
 const steps=recipes.map<ComboStep>(([sequence,motion,ms,recovery=0,lanes=1],i)=>{
  const clips=Array.isArray(sequence)?sequence:[sequence]
  return {clips,clip:clips[0],motion,ms,damage:total*weights[i]/3.4,push:resources[i],
   resource:resources[i],contacts:clips.length*lanes,recovery}
 })
 return {steps,recovery:steps.reduce((sum,step)=>sum+step.recovery,0)}
}
function heavy(total:number,recipes:Recipe[],returns:Motion[]){
 const plan=manual(total,recipes)
 // Recovery is included in each advertised action duration. The return is optional.
 plan.steps.forEach((step,i)=>{
  step.ms-=step.recovery
  Object.assign(step,{returnClip:returns[i]})
 })
 return plan
}
const punches:[Recipe,Recipe,Recipe]=[
 ['mc_punch_left','slash',310],['mc_punch_right','swing',310],
 [['mc_punch_left','mc_punch_right','mc_punch_left','mc_punch_right'],'smash',560],
]
const greatSword=heavy(1.75,[
 ['mc_gs_down','heavy_smash',950,comboTiming.groundRecovery],['mc_gs_thrust','heavy',800],['mc_gs_impale','heavy_smash',1200,comboTiming.slamRecovery],
],['mc_gs_return_ground','mc_gs_return_thrust','mc_gs_return_impale'])
greatSword.steps[2].shockwave=impaleShockwave
const greatHammer=heavy(1.90,[
 ['mc_gh_rise','heavy',950],['mc_gh_slam','heavy_smash',1150,250],
 ],['mc_gh_timeout','mc_gh_return_ground'])
greatHammer.steps[0].ready={clip:'mc_gh_ready',duration:2000}
// Keep the two retained impacts' damage and split the original combo cost between them.
greatHammer.steps[0].resource=.4
greatHammer.steps[1].resource=.6
const greatAxe=heavy(1.90,[
 ['mc_ga_slash','heavy',850,200],['mc_ga_reverse','heavy',900],['mc_ga_chop','heavy_smash',1150,350],
],['mc_ga_return_ground','mc_ga_return_ground','mc_ga_return_full'])
greatAxe.steps[0].linkDelay=90
greatAxe.steps[1].linkDelay=90
export const combos = {
 melee_1h:manual(2.30,[['sword_finish','smash',380],['sword_return','swing',340],['mc_sword_thrust','slash',400]]),
 dagger:manual(1.75,[['mc_knife_down','slash',315],['mc_knife_flat','swing',290],['knife_drive','slash',345]]),
 hammer:manual(1.90,[['mc_hammer_down','smash',430],['mc_hammer_flat','swing',390],['mc_hammer_finish','swing',440]]),
 mace:manual(1.80,[['mc_mace_down','smash',410],['mc_mace_flat','swing',365],['mc_mace_finish','smash',455]]),
 axe:manual(2.30,[['mc_axe_down','smash',410],['mc_axe_flat','swing',375],['mc_axe_finish','smash',460]]),
 spear:manual(1.75,[['thrust','slash',355],['pole_sweep','swing',390],['lunge','smash',510]]),
 polearm:manual(1.85,[['pole_drive','slash',400],['mc_pole_rise','swing',420],[['pole_drive','pole_drive'],'smash',620]]),
 melee_2h:greatSword,
 great_hammer:greatHammer,
 great_axe:greatAxe,
 cestus:manual(2,punches),
 fist:manual(2.2,punches),
 dual_dagger:manual(2,[['knife_off','slash',320],['mc_knife_flat','swing',305],['mc_dual_down','smash',375,0,2]]),
}
