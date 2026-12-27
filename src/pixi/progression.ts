export const levelCap=40
export function playerLevel(value:unknown){
 return typeof value==='number'&&Number.isFinite(value)?Math.max(1,Math.min(levelCap,Math.floor(value))):1
}
export function requiredExp(level:number){
 const current=playerLevel(level)
 if(current>=levelCap)return 0
 const offset=current-1,d=Math.max(0,current-10)
 return Math.round((100+35*offset+5*offset*offset)*(1000+80*d+2*d*d)/1000)
}
export function validExp(level:number,value:unknown){
 const limit=requiredExp(level)
 return limit&&typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(limit-1,Math.floor(value))):0
}
export function advanceExp(level:number,exp:unknown,reward:number){
 level=playerLevel(level)
 let rest=validExp(level,exp)
 if(!Number.isSafeInteger(reward)||reward<=0)return {level,exp:rest}
 rest+=reward
 while(level<levelCap&&rest>=requiredExp(level)){
  rest-=requiredExp(level)
  level++
 }
 return {level,exp:level===levelCap?0:rest}
}
const speciesFactor={Slime:100,Goblin:120,Orc:150,Dragon:0}
const rankFactor={Normal:100,Veteran:125,Elite:175,Champion:250,'Mini Boss':500,Boss:1000}
export function enemyExp(level:number,enemy:{level:number;species:keyof typeof speciesFactor;rank:keyof typeof rankFactor}){
 const difference=playerLevel(level)-enemy.level
 const eligible=difference<=2?100:difference===3?25:0
 return Math.round((8+3*(enemy.level-1))*speciesFactor[enemy.species]*rankFactor[enemy.rank]*eligible/1e6)
}
