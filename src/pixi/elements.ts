export const elements=['fire','earth','electric','wind','ice','water'] as const
export type ElementId=typeof elements[number]
export type Channel='physical'|ElementId
export type Affinity=ElementId|'neutral'
export type Channels=Partial<Record<Channel,number>>
export const spells:Record<string,ElementId>={staff:'fire',staff_1h:'ice',wand:'electric'}
export function multiplier(source:ElementId,target:Affinity){
  if(target==='neutral')return 1
  const distance=(elements.indexOf(target)-elements.indexOf(source)+6)%6
  return distance===1?1.25:distance===5?.75:1
}
export const profile=()=>({affinity:'neutral' as Affinity,res:{fire:0,earth:0,electric:0,wind:0,ice:0,water:0},extra:{} as Channels})
export type Profile=ReturnType<typeof profile>

