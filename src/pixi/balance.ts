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
const original = {
  sword: {
    speedKey:'oneHanded', recovery:200,
    steps:[
      {clip:'sword_cut', motion:'slash', ms:280, damage:.65, push:.15},
      {clip:'sword_return', motion:'swing', ms:260, damage:.65, push:.20},
      {clip:'sword_finish', motion:'smash', ms:360, damage:1, push:1},
    ],
  },
  greatsword: {
    speedKey:'heavy', recovery:350,
    steps:[
      {clip:'great_sweep', motion:'heavy', ms:550, damage:.80, push:.15},
      {clip:'great_finish', motion:'heavy_smash', ms:700, damage:1.10, push:1},
    ],
  },
} as const

type Motion = keyof typeof import('../assets/knives/rig.json')['clips'] | keyof typeof import('../assets/characters/combat/arsenal.json') | 'sword_cut'|'sword_return'|'sword_finish'|'great_sweep'|'great_finish'
function chain(clips:Motion[], factors:number[], heavy=false) {
  const template=clips.length===2 ? original.greatsword : original.sword
  return {speedKey:heavy?'heavy':'oneHanded',recovery:template.recovery,
    steps:clips.map((clip,i)=>({...template.steps[i],clip,damage:factors[i]}))}
}
export const knifeBalance={reach:.85,speed:1.35,pairedMs:940}
export const combos = {
  melee_1h:original.sword,
  melee_2h:{speedKey:'greatSword',recovery:420,steps:[
    {clip:'gs_slash',motion:'heavy',ms:730,damage:1,push:.15},
    {clip:'gs_thrust',motion:'heavy_smash',ms:150,damage:.75,push:1}
  ]} as const,
  hammer:chain(['sword_return','sword_finish'],[.78,1.12]),
  mace:chain(['sword_return','sword_finish'],[.75,1.05]),
  axe:chain(['sword_cut','sword_return','sword_finish'],[.65,.65,1]),
  great_hammer:chain(['great_sweep','great_finish'],[.75,1.15],true),
  great_axe:chain(['great_sweep','great_finish'],[.8,1.1],true),
  spear:chain(['thrust','lunge'],[.75,1]),
  polearm:chain(['pole_drive','pole_sweep'],[.8,1.05],true),
  dagger:chain(['knife_rise','knife_reverse','knife_drive'],[.48,.52,.75]),
  dual_dagger:{speedKey:'oneHanded',recovery:160,steps:[
    {clip:'knife_rise',motion:'slash',ms:180,damage:.4,push:.1},
    {clip:'knife_off',motion:'swing',ms:170,damage:.4,push:.1},
    {clip:'knife_cross',motion:'slash',ms:210,damage:.5,push:.2},
    {clip:'knife_drive',motion:'slash',ms:220,damage:.7,push:1}
  ]} as const,
  fist:chain(['jab','punch','uppercut'],[.6,.65,.95]),
  cestus:chain(['jab','punch','uppercut'],[.55,.6,.85]),
}
export type ComboStep = (typeof combos)[keyof typeof combos]['steps'][number]
