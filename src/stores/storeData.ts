import {create} from 'zustand';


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

const storageKey = 'pixi.display.v1'
function readDisplay(): Display {
    const defaults: Display = { resolution: '1920', scale: 4, pixelPerfect: true, fullscreen: false }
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

const initialState = { 
    display: readDisplay(),
    firstData: null,
}

type State = {
    display: Display
    firstData: any | null
}

type Actions = {
    setDisplay: (patch: Partial<Display>) => void
    setFirstData: (data: any) => void
}


export const useStoreData = create<State & Actions>()((set) => ({
    ...initialState,
    setDisplay: patch => set(state => {
        const display = { ...state.display, ...patch }
        try { localStorage.setItem(storageKey, JSON.stringify(display)) } catch { /* Session only. */ }
        return { display }
    }),
    setFirstData: (data) => set({ firstData: data }),
    // state
}))