// Speeds are unscaled pixels per second. Combat values are whole clip durations in ms.
export const actionMovement = {
  melee_1h: 0.85, melee_2h: 0.55, bow: 0.65, crossbow: 0.60, wand: 0.90, staff: 0.60, block: 0.70,
}
export const roll = { distance: 90, cooldownMs: 300 }
export const gameplayDefaults = {
  facingZone: 3, shieldArc: 120,
  ...actionMovement, timedBlockMs: 150, timedCooldownMs: 500,
  walk: 60, run: 150, airWalk: 60, airRun: 150,
  oneHanded: 480, heavy: 950, wand_cast: 480, staff_cast: 850,
  bow_draw: 450, bow_release: 250, crossbow_fire: 220, crossbow_reload: 850,
}
export type Gameplay = typeof gameplayDefaults
export function validGameplayValue(key: keyof Gameplay, value: number) {
  if (key==='shieldArc') return Number.isInteger(value) && value>0 && value<=180
  if (key==='facingZone') return Number.isFinite(value) && value>=0
  return Object.hasOwn(actionMovement, key)
    ? Number.isFinite(value) && value >= 0 && value <= 1
    : Number.isSafeInteger(value) && value > 0
}

export const projectileSpeeds = { arrow: 420, bolt: 600, wand: 320, staff: 250 } as const

export const knockback = {
  base:{slash:5,swing:8,smash:12,heavy:18,heavy_smash:28,bow:4,crossbow:10,wand:3,staff:15},
  perAttribute:.5, resistance:1.5, guardMultiplier:.5, durationMs:180,
}

// Existing duration controls remain the reference for attack-speed scaling.
export const combos = {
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
export type ComboStep = (typeof combos)[keyof typeof combos]['steps'][number]
