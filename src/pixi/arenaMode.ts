export const arenaBuild=import.meta.env?.VITE_ARENA_TESTING==='true'
const legacy=import.meta.env?.DEV?new URLSearchParams(location.search):null
export const arenaTools=arenaBuild||!!import.meta.env?.DEV
export const equipmentLab=arenaBuild||legacy?.has('equipment-lab')===true
export const enemiesLab=arenaBuild||legacy?.has('enemy-lab')===true
export const isolatedArena=equipmentLab||enemiesLab||arenaTools
