export const arenaTools=import.meta.env?.VITE_ARENA_TESTING!=='false'
export const arenaBuild=arenaTools&&(!!import.meta.env?.PROD||import.meta.env?.VITE_ARENA_TESTING==='true')
const legacy=arenaTools&&import.meta.env?.DEV?new URLSearchParams(location.search):null
export const equipmentLab=arenaBuild||legacy?.has('equipment-lab')===true
export const enemiesLab=arenaBuild||legacy?.has('enemy-lab')===true
export const isolatedArena=arenaTools
