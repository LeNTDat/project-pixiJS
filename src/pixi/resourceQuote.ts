export type Resource='Mana'|'Stamina'
export const quoteSettings={duration:1500,cooldown:1000,fade:350}
export class ResourceQuote{
 private next:Partial<Record<Resource,number>>={}
 current?:Resource
 start=0
 private config:typeof quoteSettings
 constructor(config=quoteSettings){this.config=config}
 reject(kind:Resource,now=performance.now()){
  if(now<(this.next[kind]??0))return
  this.next[kind]=now+this.config.cooldown
  this.current=kind
  this.start=now
 }
 sample(now=performance.now()){
  const age=now-this.start
  if(age>=this.config.duration)this.current=undefined
  if(!this.current)return
  return {text:'Out of '+this.current+'!',color:this.current==='Mana'?0x94d5ff:0xaff79e,
   rise:Math.round(8*age/this.config.duration),alpha:Math.min(1,(this.config.duration-age)/this.config.fade)}
 }
 clear(){this.current=undefined;this.next={}}
}
