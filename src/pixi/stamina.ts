import {profiles,type Weapon} from './arsenal.ts'
import {gameplayDefaults,type Gameplay} from './balance.ts'

export function cost(key:Weapon,g=gameplayDefaults){
  if(profiles[key].cost)return 0
  switch(key){
    case 'dual_dagger':case 'dagger':case 'fist':case 'cestus':return g.stLight
    case 'spear':case 'polearm':return g.stPole
    case 'bow':return g.stBow
    case 'crossbow':return g.stCrossbow
    case 'shuriken':return g.stThrow
    default:return profiles[key].twoHanded?g.stHeavy:g.stMelee
  }
}
export function absorb(incoming:number,guarded:number,available:number,ratio=.5){
  const prevented=Math.min(incoming-guarded,available/ratio)
  return {damage:incoming-prevented,spent:prevented*ratio}
}
export class Stamina{
  settings:Gameplay=gameplayDefaults
  value=this.settings.stMax
  runningCost=1
  regenScale=1
  naturalRegenScale=1
  auraRegenScale=1
  running=false
  delay=0
  rate=0
  private base=gameplayDefaults
  private extra=0
  capacity(extra:number){this.extra=extra;this.configure(this.base)}
  configure(g:Gameplay){
    this.base=g
    this.settings={...g,stMax:g.stMax+this.extra}
    this.value=Math.max(0,Math.min(this.settings.stMax,this.value))
  }
  reset(){this.running=false;this.delay=this.rate=0;this.value=this.settings.stMax}
  spend(amount:number){
    if(amount>this.value+1e-9)return false
    if(amount>0){
      this.value=this.value-amount<1e-9?0:this.value-amount
      this.delay=this.settings.stDelay
      this.rate=0
      if(!this.value)this.running=false
    }
    return true
  }
  tick(ms:number,moving:boolean,action:boolean){
    const g=this.settings
    if(!this.value)this.running=false
    if(this.running&&moving&&g.stRun){
      this.spend(Math.min(this.value,g.stRun*this.runningCost*ms/1000))
      return
    }
    const recoverMs=Math.max(0,ms-this.delay)
    this.delay=Math.max(0,this.delay-ms)
    this.rate=action||this.delay>0?0:(moving?g.stWalk:g.stIdle)*this.naturalRegenScale*this.regenScale*this.auraRegenScale
    if(recoverMs&&this.rate)this.value=Math.min(g.stMax,this.value+recoverMs*this.rate/1000)
  }
}
