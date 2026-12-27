export const sealCategories=['Recovery','Offensive','Guardian','Elemental','Support','Resonance'] as const
export type SealEffect=
 |{kind:'Recovery';manaRegen:number;staminaRegen:number}
 |{kind:'Guardian';trigger:'healthBelow';threshold:number;capacity:number;duration:number;cooldown:number}

// Resonance Seal categories remain catalog design only until Player skills exist.
export class SealAura{
 private id?:string
 private effect?:SealEffect
 private shield=0
 private expires=0
 private readyAt=new Map<string,number>()
 equip(id?:string,effect?:SealEffect){
  if(this.id!==id||this.effect!==effect){this.shield=0;this.expires=0}
  this.id=id;this.effect=effect
 }
 absorb(damage:number,healthRatio:number,now:number){
  const effect=this.effect
  if(!this.id||effect?.kind!=='Guardian'||damage<=0)return damage
  if(now>=this.expires)this.shield=0
  if(!this.shield&&healthRatio<=effect.threshold&&now>=(this.readyAt.get(this.id)??0)){
   this.shield=effect.capacity
   this.expires=now+effect.duration
   this.readyAt.set(this.id,now+effect.cooldown)
  }
  const absorbed=Math.min(damage,this.shield)
  this.shield-=absorbed
  return damage-absorbed
 }
}
