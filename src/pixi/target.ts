export const enemyHud={timeoutMs:5000}
export class CombatFocus {
  id:string|null=null
  remaining=0
  attack(id:string){this.id=id;this.remaining=enemyHud.timeoutMs}
  tick(ms:number,alive:boolean){
    this.remaining=Math.max(0,this.remaining-ms)
    if(!alive||!this.remaining)this.id=null
    return this.id
  }
  clear(){this.id=null;this.remaining=0}
}
