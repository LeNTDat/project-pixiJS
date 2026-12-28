import {elements,type Channels,type ElementId} from './elements.ts'
function effect(name:string,amount:number,duration:number,effect:string){
  return Object.freeze({name,amount,duration,effect})
}
export const config=Object.freeze({
  poison:effect('Poison',20,6000,'HP loss per second'),
  burn:effect('Burn',25,5000,'Half HP recovery'),
  ignite:effect('Ignite',20,5000,'1% resolved fire per second'),
  slow:effect('Slow',25,3000,'−30% movement'),
  confuse:effect('Confuse',20,2000,'Reverse movement'),
  paralyze:effect('Paralyze',20,1500,'No actions'),
  blind:effect('Blind',25,3000,'−40 accuracy'),
  frozen:effect('Frozen',20,2000,'No movement or attacks'),
  wet:effect('Wet',50,5000,'−20 electric RES'),
  bind:effect('Bind',20,2500,'No movement'),
  trembling:effect('Trembling',25,3000,'−25% attack speed'),
  overbalance:effect('Overbalance',20,800,'Interrupt and stagger')
})
export type Status=keyof typeof config
export const statuses=Object.keys(config) as Status[]
const mapping:Record<ElementId,Status[]>={earth:['poison','bind'],fire:['burn','ignite'],wind:['blind'],water:['wet'],ice:['frozen'],electric:['paralyze']}
export type Meter={key:Status,value:number,left:number,idle:number}
export type Command={side:'player'|'dummy',key:Status,action:'activate'|'build'|'clear'}
export const tuning={poisonDps:2}
export class Effects{
  durationScale:(key:Status)=>number=()=>1
  meters:Meter[]=[]
  fire=0
  clear(){this.meters=[];this.fire=0}
  active(key:Status){return this.remaining(key)>0}
  remaining(key:Status){return this.meters.find(m=>m.key===key)?.left??0}
  get disabled(){return this.active('paralyze')||this.active('overbalance')}
  get rooted(){return this.disabled||this.active('bind')||this.active('frozen')}
  get speed(){return this.rooted?0:this.active('slow')?.7:1}
  get attackSpeed(){return this.active('trembling')?.75:1}
  get canAttack(){return !this.disabled&&!this.active('frozen')}
  direction(n:number){return this.rooted?0:this.active('confuse')?-n:n}
  build(key:Status,fire=0,direct=false,bonus=0){
    let m=this.meters.find(v=>v.key===key)
    if(!m){m={key,value:0,left:0,idle:0};this.meters.push(m)}
    if(m.left)return
    m.idle=0
    m.value+=config[key].amount*(1+bonus/100)
    if(direct||m.value>=100){
      m.left=config[key].duration*this.durationScale(key)
      m.value=0
      if(key==='ignite')this.fire=fire
    }
  }
  hit(channels:Channels,bonus=0){
    for(const element of elements)if((channels[element]??0)>0)
      for(const key of mapping[element])this.build(key,channels.fire,false,bonus)
  }
  dotChannels(ms:number){
    return {poison:Math.min(ms,this.remaining('poison'))*tuning.poisonDps/1000,fire:Math.min(ms,this.remaining('ignite'))*this.fire*.01/1000}
  }
  tick(ms:number){
    const damage=(Math.min(ms,this.remaining('poison'))*tuning.poisonDps+Math.min(ms,this.remaining('ignite'))*this.fire*.01)/1000
    for(const m of this.meters){
      if(m.left)m.left=Math.max(0,m.left-ms)
      else{
        m.value=Math.max(0,m.value-Math.max(0,ms-Math.max(0,3000-m.idle))*.01)
        m.idle+=ms
      }
    }
    if(this.meters.length)this.meters=this.meters.filter(m=>m.value||m.left)
    return damage
  }
}
