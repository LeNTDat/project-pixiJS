export type Resource='Mana'|'Stamina'
export const messages={
 Mana:'Not enough mana',Stamina:'Not enough stamina',
 Block:'Cannot block now',Skill:'Skill is on cooldown',
}
export type Rejection=keyof typeof messages
export const quoteSettings={duration:1500,cooldown:1000,fade:350}
export class ResourceQuote{
 private next:Partial<Record<Rejection,number>>={}
 current?:Rejection
 start=0
 private config:typeof quoteSettings
 constructor(config=quoteSettings){this.config=config}
 reject(kind:Rejection,now=performance.now()){
  if(this.current===kind&&now-this.start<this.config.duration)return
  if(now<(this.next[kind]??0))return
  this.next[kind]=now+this.config.cooldown
  this.current=kind
  this.start=now
 }
 sample(now=performance.now()){
  const age=now-this.start
  if(age>=this.config.duration)this.current=undefined
  if(!this.current)return
  return {text:messages[this.current],color:this.current==='Mana'?0x94d5ff:this.current==='Stamina'?0xaff79e:0xffdf98,
   rise:Math.round(8*age/this.config.duration),alpha:Math.min(1,(this.config.duration-age)/this.config.fade)}
 }
 clear(){this.current=undefined;this.next={}}
}
