import type {ElementId} from './elements.ts'
export type NaturalSkill={
 name:string,action:string,range:number,stamina:number,mana:number,cooldown:number,
 element?:ElementId,radius?:number
}
// Missing offensive balance values are provisional. The original basic attacks
// retain their costs and profiles. Pink's approved values live with its heal AI.
export const slimeSkills:Record<string,NaturalSkill>={
 Green:{name:'Elastic Strike',action:'attack_elastic',range:69,stamina:8,mana:0,cooldown:3000},
 Blue:{name:'Water Splash',action:'attack_spit',range:225,stamina:8,mana:5,cooldown:4000,element:'water'},
 Red:{name:'Flame Burst',action:'attack_body_slam',range:58,radius:58,stamina:8,mana:5,cooldown:4000,element:'fire'},
 Yellow:{name:'Electric Pulse',action:'attack_body_slam',range:60,radius:60,stamina:8,mana:5,cooldown:4000,element:'electric'},
 Purple:{name:'Poison Pool',action:'attack_body_slam',range:55,radius:55,stamina:8,mana:5,cooldown:5000,element:'earth'},
 Orange:{name:'Earth Prison',action:'attack_elastic',range:69,stamina:8,mana:5,cooldown:4000,element:'earth'},
 Cyan:{name:'Frost Nova',action:'attack_body_slam',range:60,radius:60,stamina:8,mana:5,cooldown:4000,element:'ice'},
 White:{name:'Wind Blast',action:'attack_spit',range:225,stamina:8,mana:5,cooldown:4000,element:'wind'},
 Pink:{name:'Healing Pulse',action:'healing_pulse',range:180,stamina:0,mana:0,cooldown:8000},
 Black:{name:'Life Absorption',action:'passive',range:0,stamina:0,mana:0,cooldown:0}
}
export const dragonSkills:NaturalSkill[]=[
 {name:'Dragon Bite',action:'attack_bite',range:282,stamina:20,mana:0,cooldown:550},
 {name:'Claw Strike',action:'attack_claw',range:145,stamina:20,mana:0,cooldown:550},
 {name:'Tail Sweep',action:'attack_tail',range:178,stamina:20,mana:0,cooldown:550},
 {name:'Ground Slam',action:'attack_stomp',range:131,stamina:20,mana:0,cooldown:550},
 {name:'Fire Breath',action:'attack_fire_breath',range:410,stamina:20,mana:10,cooldown:550,element:'fire'},
 {name:'Fire Projectile',action:'attack_fireball',range:460,stamina:20,mana:10,cooldown:550,element:'fire'}
]
export const naturalPressure:Record<string,number>={attack_body_slam:5,attack_jump:8,attack_spit:3,attack_elastic:7,attack_bite:25,attack_claw:20,attack_tail:30,attack_stomp:40,attack_fire_breath:3,attack_fireball:0}
