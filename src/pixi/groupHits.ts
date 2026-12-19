import type {Channel} from './elements.ts'
import type {Modifiers} from './equipmentData.ts'
export type Target={id:string,x:number,y:number,hp:number,armor:number,poison?:number}
export type Strike={source:string,x:number,y:number,facing:number,type:Channel,raw:number,secondary?:string}
export function propagate(m:Modifiers,attack:Strike,targets:Target[]){
 const out:{id:string,source:string,damage:number,secondary:true}[]=[]
 if(attack.secondary)return out
 const first=targets.find(t=>t.id===attack.source)
 if(!first)return out
 const remaining=new Map(targets.filter(t=>t.hp>0&&t.id!==first.id).map(t=>[t.id,t]))
 const dist=(a:Target,b:Target)=>Math.hypot(a.x-b.x,a.y-b.y)
 const send=(target:Target,source:string,factor:number,penetration=0)=>{
  const damage=Math.min(target.hp,attack.raw*factor*(attack.type==='physical'?100/(100+target.armor*(1-penetration)):1))
  target.hp-=damage;remaining.delete(target.id)
  out.push({id:target.id,source,damage,secondary:true})
 }
 if(m.S12>=3&&first.hp<=0&&first.poison){
  for(const t of remaining.values())if(dist(t,first)<=80){
   send(t,'Toxic Bloom',24/Math.max(1,attack.raw))
   t.poison=Math.min(100,(t.poison??0)+20)
  }
 }else if(m.LT31||m.LT36){
  let from=first
  for(let j=1;j<=(m.LT31?3:2);j++){
   const t=[...remaining.values()].sort((a,b)=>dist(a,from)-dist(b,from))[0]
   if(!t||dist(t,from)>140)break
   send(t,m.LT31?'Ricochet':'Spell Chain',m.LT31?(m['LT31+']?.85:.8)**j:m['LT36+']?.75:.6)
   from=t
  }
 }else{
  for(const t of [...remaining.values()].sort((a,b)=>Math.abs(a.x-attack.x)-Math.abs(b.x-attack.x))){
   const dx=(t.x-attack.x)*attack.facing,aligned=Math.abs(t.y-first.y)<18
   if(m.LT21&&Math.abs(dx)<=85)send(t,'Whirlwind',m['LT21+']?.75:.6)
   if(dx<=0||!aligned)continue
   if(m.LT23&&dx<=72)send(t,'Impale',m['LT23+']?1.25:1)
   if(m.LT29&&out.length<2)send(t,'Piercing Bolt',1,m['LT29+']?.375:.3)
   if(m.LT17&&dx<=230)send(t,'Moon Cleaver',m['LT17+']?.75:.6)
   if(m.LT25&&dx<=82)send(t,'Sweeping Death',1)
  }
  if(m.LT25&&out.length){
   const hitIds=new Set([first.id,...out.map(o=>o.id)])
   for(const id of hitIds){
    const t=targets.find(t=>t.id===id)!
    if(t.hp>0)send(t,'Reverse sweep',m['LT25+']?.75:.6)
   }
  }
 }
 return out
}
