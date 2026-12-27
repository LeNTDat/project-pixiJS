import {elements} from '../pixi/elements'
import type {Command,Meter} from '../pixi/status'
import type {Ground} from '../pixi/ground'
import { restore, starter, type Inventory } from '../pixi/inventory'
import { initialVitals, trainingDefaults, type Training, type Feedback } from '../pixi/encounter'
import {create} from 'zustand';
import { gameplayDefaults, validGameplayValue, type Gameplay } from '../pixi/balance'


export const resolutions = {
    1280: '1280 × 720 — HD',
    1600: '1600 × 900 — HD+',
    1920: '1920 × 1080 — Full HD',
    2560: '2560 × 1440 — QHD',
    3840: '3840 × 2160 — 4K',
    auto: 'Auto — Fit viewport',
} as const

export type Display = {
    resolution: `${keyof typeof resolutions}`
    scale: number
    pixelPerfect: boolean
    fullscreen: boolean
}

import type {EnemyManager} from '../pixi/enemies'
import {arenaBuild,arenaTools,equipmentLab,enemiesLab,isolatedArena} from '../pixi/arenaMode'
export const enemyLab=enemiesLab
export const lab=equipmentLab
const arenaKey=(key:string)=>'pixi.lab.arena.'+key+'.v1'
const storageKey = arenaBuild?arenaKey('display'):enemyLab?'pixi.lab.enemy.display.v1':lab?'pixi.lab.display.v1':arenaTools?arenaKey('display'):'pixi.display.v1'
export const defaults: Display = { resolution: '1920', scale: 1, pixelPerfect: true, fullscreen: false }
function readDisplay(): Display {
    try {
        const value = JSON.parse(localStorage.getItem(storageKey) || 'null')
        if (value && typeof value.resolution === 'string' &&
            Object.hasOwn(resolutions, value.resolution) && [1, 2, 3, 4].includes(value.scale) &&
            typeof value.pixelPerfect === 'boolean' && typeof value.fullscreen === 'boolean') {
            return value
        }
    } catch { /* Storage may be disabled. */ }
    return defaults
}

const gameplayKey = arenaBuild?arenaKey('gameplay'):enemyLab?'pixi.lab.enemy.gameplay.v1':lab?'pixi.lab.gameplay.v1':arenaTools?arenaKey('gameplay'):'pixi.gameplay.v1'
function validatedGameplay(input: unknown, base = gameplayDefaults): Gameplay {
    const result = { ...base }
    if (!input || typeof input !== 'object') return result
    for (const key of Object.keys(result) as (keyof Gameplay)[]) {
        const value = (input as Partial<Gameplay>)[key]
        if (typeof value === 'number' && validGameplayValue(key, value)) result[key] = value
    }
    return result
}

function readGameplay() {
    try { return validatedGameplay(JSON.parse(localStorage.getItem(gameplayKey) || 'null')) }
    catch { return { ...gameplayDefaults } }
}

const trainingKey = arenaBuild?arenaKey('training'):enemyLab?'pixi.lab.enemy.training.v1':lab?'pixi.lab.training.v1':arenaTools?arenaKey('training'):'pixi.training.v1'
function readTraining(): Training {
    const config = structuredClone(trainingDefaults)
    try {
        const data = JSON.parse(localStorage.getItem(trainingKey) || '{}')
        for (const side of ['player','dummy'] as const) {
            const v=data.profiles?.[side], out=config.profiles[side]
            if(elements.includes(v?.affinity))out.affinity=v.affinity
            for(const key of ['physical',...elements] as const){
                const n=v?.extra?.[key]
                if(Number.isFinite(n)&&n>=0&&n<=99999)out.extra[key]=n
                if(key!=='physical'&&Number.isFinite(v?.res?.[key]))out.res[key]=Math.max(-50,Math.min(80,v.res[key]))
            }
            for (const key of Object.keys(config[side]) as (keyof Training['player'])[]) {
                const n = data[side]?.[key]
                if (Number.isSafeInteger(n) && n >= 0 && n <= 999) config[side][key] = n
            }
        }
        for (const key of ['hp','physical','interval','position','warning'] as const) {
            const min = { hp: 1, physical: 0, interval: 500, position: -1920, warning: 100 }[key]
            if (Number.isSafeInteger(data[key]) && data[key] >= min && data[key] <= 99999) config[key] = data[key]
        }
        if (['passive','bow','crossbow','wand','staff'].includes(data.mode)) config.mode = data.mode
    } catch { /* Keep safe defaults. */ }
    return config
}
import {discover,qualifyInventory} from '../pixi/inventory'
const inventoryKey=arenaBuild?arenaKey('inventory'):enemyLab?'pixi.lab.enemy.inventory.v1':lab?'pixi.lab.inventory.v1':arenaTools?arenaKey('inventory'):'pixi.inventory.v1'
function readInventory(natural:Training['player']) {
    try {
        const saved=localStorage.getItem(inventoryKey) ?? (isolatedArena?null:localStorage.getItem('pixi.equipment.v1'))
        const inventory=discover(qualifyInventory(restore(JSON.parse(saved || 'null')),natural))
        try { localStorage.setItem(inventoryKey,JSON.stringify(inventory)) } catch { /* Session only. */ }
        return inventory
    } catch { return qualifyInventory(starter(),natural) }
}
const training = readTraining()
const initialState = {
    inventory: readInventory(training.player),
    enemies:null as EnemyManager|null,
    enemyTick:0,
    resourceSetup: null as {health:number;mana:number;stamina:number}|null,
    rewardRolls: [] as {source:string;id:string;result:string}[],
    rewardFixture: null as ((input:import('../pixi/rewards').RewardInput,seed:number,base?:import('../pixi/equipmentData').Rarity)=>void)|null,
    progressionNotice: null as {xp:number;level:number;levels:number}|null,
    autoSpawn:false,
    command: null as Command|null,
    combatTarget:null as string|null,
    meters:{player:[] as Meter[],dummy:[] as Meter[]},
    ground: [] as Ground[],
    dropItem: (_index:number,_id:string):boolean=>false,
    training,
    energy:100,regen:0,running:false,
    vitals: initialVitals(training),
    debug: { hits: false, bodies: false, projectiles: false, guard: false },
    log: [] as Feedback[],
    reset: 0, resetDummy: 0,
    gameplay: readGameplay(),
    display: readDisplay(),
    firstData: null,
}

type State = typeof initialState & {
    gameplay: Gameplay
    display: Display
    firstData: any | null
}

type Actions = {
    exchange: (next?:{inventory:Inventory,ground:Ground[]})=>boolean
    setInventory: (inventory:Inventory) => void
    setTraining: (patch: Partial<Training>) => void
    setGameplay: (patch: Partial<Gameplay>) => void
    setDisplay: (patch: Partial<Display>) => void
    setFirstData: (data: any) => void
}


export const useStoreData = create<State & Actions>()((set,get) => ({
    ...initialState,
    exchange: next=>{
        if(!next)return false
        next={...next,inventory:discover(qualifyInventory(next.inventory,get().training.player))}
        try {localStorage.setItem(inventoryKey,JSON.stringify(next.inventory))} catch {return false}
        set(next)
        return true
    },
    setInventory: inventory=>{
        inventory=discover(qualifyInventory(inventory,get().training.player))
        try { localStorage.setItem(inventoryKey,JSON.stringify(inventory)) } catch { /* Session only. */ }
        set({inventory})
    },
    setTraining: patch => set(state => {
        const training = { ...state.training, ...patch }
        try { localStorage.setItem(trainingKey, JSON.stringify(training)) } catch { /* Session only. */ }
        if(!patch.player)return {training}
        const inventory=discover(qualifyInventory(state.inventory,training.player))
        try { localStorage.setItem(inventoryKey,JSON.stringify(inventory)) } catch { /* Session only. */ }
        return {training,inventory}
    }),
    setGameplay: patch => set(state => {
        const gameplay = validatedGameplay(patch, state.gameplay)
        try { localStorage.setItem(gameplayKey, JSON.stringify(gameplay)) } catch { /* Session only. */ }
        return { gameplay }
    }),
    setDisplay: patch => set(state => {
        const display = { ...state.display, ...patch }
        try { localStorage.setItem(storageKey, JSON.stringify(display)) } catch { /* Session only. */ }
        return { display }
    }),
    setFirstData: (data) => set({ firstData: data }),
    // state
}))
