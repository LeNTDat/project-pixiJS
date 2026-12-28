import {propagate,type Target} from './groupHits.ts'
import {powers,sets} from './content.ts'
import {elements,type Channel,type Channels,type ElementId} from './elements.ts'
import type {Encounter,Fighter} from './encounter.ts'
import type {Attack,Point,Stats,Shot} from './rules.ts'
import type {EventKind} from './legend.ts'
import type {Modifiers} from './equipmentData.ts'
import type {Status} from './status.ts'

export type Echo={due:number,source:string,amount:number,type:Channel,x:number,radius:number,push?:number,status?:Status}
export const tuning={bossCap:60,retributionCap:150,range:120,combat:5000,wardRadius:105,chargeMs:1500}
const cycle:ElementId[]=['earth','fire','water','ice','wind','electric']
export type PowerHost=Pick<Encounter,'stats'|'target'|'dummyX'|'enemies'|'effects'|'onReject'> & {
 vitals:Pick<Encounter['vitals'],'health'|'mana'|'dummyHealth'>
 stamina:Pick<Encounter['stamina'],'value'|'settings'|'running'|'runningCost'|'regenScale'|'spend'>
 enemyTarget?:()=>boolean
 oneResurrection?:boolean
}
export class PowerState{
 a:PowerHost
 random:()=>number
 m:Modifiers={}
 resurrected=false
 time=0
 until:Modifiers={}
 counts:Modifiers={}
 cooldown:Modifiers={}
 pending:Echo[]=[]
 nearby:Target[]=[]
 marks:{x:number,source:string,end:number,type:Channel}[]=[]
 progress:(event:EventKind,n?:number)=>void=()=>{}
 emit:(e:Echo)=>void=()=>{}
 x=0;facing=1;moving=false;still=0;running=0;guard=0;committed=false
 final=false;opening=false;charge=0;shield=0;absorbed=0;stored=0;retaliate=0;extension=0
 center:Point={x:0,y:0}
 trail=0;ice=0;magic=0;targetFacing=-1;boss=false;species='dummy'
 constructor(a:PowerHost,rng:()=>number){this.a=a;this.random=rng}
 clearTarget(){
  for(const k of ['mark','moon','weak','inside','break'])this.counts[k]=0
  this.until.lunar=0;this.pending=[]
 }
 get v(){return this.a.vitals}
 get s(){return this.a.stats}
 get st(){return this.a.stamina}
 get target(){return this.a.effects.dummy}
 get distance(){return Math.abs(this.a.dummyX-this.x)}
 get behind(){return (this.x-this.a.dummyX)*this.targetFacing<0}
 has(id:number){return !!this.m['LT'+String(id).padStart(2,'0')]}
 // Each numeric upgrade has its own value. Discrete effects get a separate benefit.
 val(id:number,normal:number,up:number){const k='LT'+String(id).padStart(2,'0');return !this.m[k]?0:this.m[k+'+']?up:normal}
 n(k:string){return this.m[k]??0}
 live(k:string){return this.until[k]>this.time}
 start(k:string,ms:number){this.until[k]=this.time+ms}
 ready(k:string,ms:number){
  if(this.cooldown[k]>this.time)return false
  this.cooldown[k]=this.time+ms;return true
 }
 count(k:string,cap=Infinity){return this.counts[k]=Math.min(cap,(this.counts[k]??0)+1)}
 every(k:string,n:number){return this.count(k)%n===0}
 sync(m:Modifiers={}){
  this.m=m
  if(!this.has(15))this.counts.shadow=0
  if(!this.has(53))this.until.lifeGuard=0
  for(let id=1;id<=5;id++)if(!this.full(id))this.until['R'+id]=0
  if(!this.full(5))this.shield=0
  if(!this.full(3))this.stored=0
  if(!this.full(1))this.until.blood=0
  if(!this.full(2))this.until.cast=0
  if(!this.full(9)){this.counts.moon=0;this.until.lunar=0}
  if(!this.full(10))this.counts.script=0
  if(!this.full(13))this.until.trail=0
  if(!this.full(14))this.until.winter=0
  if(!this.has(14))this.counts.counter=0
  if(!this.has(50))this.counts.mark=0
  if(!this.has(38))this.charge=0
  if(!this.full(4))this.until.veil=0
  if(!this.full(6))this.until.spring=0
  if(!this.has(46))this.retaliate=0
  if(!this.has(55)&&!this.has(51)&&!this.fortress&&!this.live('blood'))return
  this.a.effects.player.meters=this.a.effects.player.meters.filter(m=>!this.immune(m.key))
 }
 full(id:number){return this.m['S'+id]>=sets[id-1].pieces.length}
 get power(){return [1,2,3,4,5].find(id=>this.full(id))??0}
 get mode(){return this.power&&this.live('R'+this.power)?this.power:0}
 get channeling(){return this.mode===2&&this.live('cast')}
 get fortress(){return this.mode===3}
 get wind(){return this.running>=3000&&this.has(58)}
 get unstoppable(){return this.committed&&this.has(18)}
 get rigid(){return this.fortress||this.unstoppable||this.has(45)&&this.guard>=2000}
 get quick(){return 1-this.val(59,.3,.375)}
 get speed(){
  const hits=this.live('rhythm')?this.counts.rhythm:0
  return 1+hits*(this.n('UT05')*.02+this.val(2,.05,.0625))+(this.live('blood')?.3:0)+(this.mode===1?.3:0)+this.momentum
 }
 get momentum(){return this.live('momentum')?this.val(62,.05,.0625)*this.counts.momentum:0}
 get move(){
  return (1+this.momentum+(this.mode===4?.2:0)+(this.m.S13>=2?.1:0)+
   (this.live('combat')?0:this.n('CT01')*.05+(this.full(11)?.15:0))+(this.wind?this.val(58,.25,.32):0))*(this.fortress?.75:1)
 }
 get pickup(){return 50*(1+this.n('CT07')*.3+(this.full(11)?.5:0))}
 get guardCost(){return (1-(this.m.guardSaving??0)/100)*(this.fortress?.5:1)*(this.guard>=2000?1-this.val(45,.5,.625):1)}
 get hpRate(){return 1+this.n('CT02')*.15}
 get mpRate(){return (this.moving?1:1+this.n('CT03')*.15)*(this.mode===5?2:1)}
 get flow(){return 1-(this.live('rhythm')?this.val(11,.1,.125)*this.counts.rhythm:0)}
 get baseMagic(){return this.s.magicalDamageBonus+15*(this.m.baseScale??1)}
 onHeal?:(amount:number)=>void
 heal(hp=0,mp=0,st=0){
  if(!this.v.health)return
  const before=this.v.health
  this.v.health=Math.min(this.s.maxHealth,this.v.health+hp)
  if(this.v.health>before)this.onHeal?.(this.v.health-before)
  this.v.mana=Math.min(this.s.maxMana,this.v.mana+mp)
  this.st.value=Math.min(this.st.settings.stMax,this.st.value+st)
 }
 activate(point:Point){
  const id=this.power,k='R'+id
  if(!id||!this.v.health||powers[id-1].passive)return false
  if(this.cooldown[k]>this.time){this.a.onReject('Skill');return false}
  if(id===2){
   if(this.v.mana<this.s.maxMana/2){this.a.onReject('Mana');return false}
   this.v.mana-=this.s.maxMana/2;this.center={...point};this.magic=this.baseMagic
   this.start('cast',1500);this.counts.pulse=0
  }
  if(id===4&&!this.st.spend(30)){this.a.onReject('Stamina');return false}
  this.start(k,id===2?9500:id===3?12000:10000)
  this.ready(k,powers[id-1].cd*1000)
  this.sync(this.m)
  return true
 }
 immune(k:Status){
  return this.live('clean')&&this.mode===5||this.has(51)&&(k==='blind'||k==='confuse')||
    (this.fortress||this.live('blood'))&&(k==='trembling'||k==='overbalance')||
    k==='overbalance'&&(this.has(55)||this.unstoppable)
 }
 status(k:Status){
  if(this.immune(k))return 0
  if(this.n('UT07')&&this.random()<.15*this.n('UT07')&&this.ready('purify',20000))return 0
  return (1-this.n('CT08')*.1)*(1-this.val(51,0,.1))
 }
 defend<T extends Stats>(stats:T){
  const res={...stats.res}
  for(const e of elements)res[e]+=(this.fortress?20:this.mode===5?30:0)+(this.live(e)?this.n('UT06')*15+this.val(63,30,38):0)
  return {...stats,res,physicalDefense:stats.physicalDefense*(this.fortress?2:1)}
 }
 get invulnerable(){return this.live('invulnerable')&&this.full(1)||this.live('lifeGuard')&&this.has(53)}
 damage(amount:number,channels:Channels={},melee=false,prevented=0){
  if(this.invulnerable)return 0
  const hp=this.v.health/this.s.maxHealth
  const before=amount
  amount*=(hp<.3?.85**this.n('UT01'):1)*(this.full(3)&&this.still>=2000?.75:1)*(this.fortress?.7:1)*(this.unstoppable?1-this.val(18,.3,.375):1)
  if(this.fortress)this.stored=Math.min(this.s.maxHealth*2,this.stored+.2*(before-amount+prevented))
  if(this.has(41)&&hp<.3){
   const cost=Math.min(this.v.mana,amount*this.val(41,.5,.625));this.v.mana-=cost;amount-=cost
  }
  const elemental=elements.reduce((n,e)=>n+(channels[e]??0),0)
  const ratio=elemental/Math.max(.001,elemental+(channels.physical??0))
  if(this.shield>0){
   const absorbed=Math.min(this.shield,amount);this.shield-=absorbed;amount-=absorbed;this.absorbed+=absorbed*ratio
   if(!this.shield)this.burst()
  }
  if(amount>0){
   for(const e of elements)if(channels[e])this.start(e,5000)
   if(this.full(5))this.heal(0,Math.min(amount,this.v.health)*ratio*.2)
   if(melee&&this.has(54))this.echo('Thorn Armor',(this.a.enemyTarget?Math.min(amount,this.v.health):amount)*this.val(54,.2,.25))
  }
  return amount
 }
 survive(){
  const hp=this.v.health/this.s.maxHealth
  if(!hp){
   if(this.full(1)&&(!this.a.oneResurrection||!this.resurrected)&&this.ready('R1',powers[0].cd*1000)){
    this.resurrected=true
    this.v.health=this.s.maxHealth*.5;this.st.value=this.st.settings.stMax
    this.extension=0;this.start('kneel',500);this.start('R1',15000);this.start('invulnerable',3000);this.echo('Resurrection',0,'physical',400,this.x,130,28)
   }else if(this.has(53)&&this.ready('life',180000)){
    this.v.health=1;this.start('lifeGuard',this.val(53,2000,2500))
   }else{this.pending=[];this.until.R4=0}
   return
  }
  if(hp<.3&&this.full(1)&&this.ready('blood',90000)){this.start('blood',10000);this.sync(this.m)}
  if(hp<.4&&this.full(6)&&this.ready('spring',60000))this.start('spring',5000)
  if(hp<.35&&this.full(5)&&this.ready('R5',powers[4].cd*1000)){
   this.start('R5',10000);this.start('clean',3000);this.shield=this.s.maxMana/2;this.absorbed=0;this.a.effects.player.clear()
  }
 }
 burst(){
  this.echo('Sanctuary',this.absorbed*.5,'ice',0,this.x,140)
  this.absorbed=this.shield=0;this.until.R5=0
 }
 dodge(){
  this.progress('dodge')
  if(this.n('UT04')&&this.ready('adrenaline',5000))this.heal(0,0,15*this.n('UT04'))
  if(this.full(4))this.start('veil',3000)
  if(this.has(14))this.counts.counter=1
  if(this.has(15))this.counts.shadow=1
 }
 block(perfect:boolean,amount:number,projectile:boolean){
  this.progress('block')
  if(this.has(46))this.retaliate=Math.min(tuning.retributionCap,this.retaliate+amount*this.val(46,.3,.375))
  if(this.full(10)&&this.counts.script){this.echo('Forbidden Spell',this.counts.script,'electric');this.counts.script=0}
  if(!perfect)return
  this.progress('perfect')
  if(this.has(14))this.counts.counter=1
  if(this.full(8))this.counts.solar=1
  if(projectile&&this.has(43))this.echo('Mirror Guard',amount*this.val(43,1,1.25))
  if(this.has(44)&&this.front)this.echo('Shield Bash',12,'physical',0,this.x,90,this.val(44,30,38),'overbalance')
 }
 get front(){return (this.a.dummyX-this.x)*this.facing>=0}
 echo(source:string,amount:number,type:Channel='physical',delay=0,x=this.a.dummyX,radius=Infinity,push=0,status?:Status){
  this.pending.push({source,amount,type,due:this.time+delay,x,radius,push,status})
 }
 kill(){
  this.heal(this.s.maxHealth*(.03*this.n('UT02')+this.val(22,.08,.1)),this.s.maxMana*.05*this.n('UT03'),this.st.settings.stMax*this.val(22,.15,.19))
  if(this.has(62)){if(!this.live('momentum'))this.counts.momentum=0;this.count('momentum',5);this.start('momentum',8000)}
  if(this.has(64)&&this.every('soul',10)){
   const f=this.val(64,.2,.25);this.heal(this.s.maxHealth*f,this.s.maxMana*f,this.st.settings.stMax*f)
  }
  if(this.mode===1&&this.extension<10){this.until.R1+=1000;this.extension++}
  if(this.full(12)&&this.target.active('poison')){
   this.echo('Toxic Bloom',24,'earth',0,this.a.dummyX,80)
   this.spread('earth',24,true)
  }
  if(this.species==='slime'||this.species==='orc')this.progress(this.species)
 }
 get free(){return this.has(42)&&((this.counts.spells??0)+1)%6===0}
 cost(n:number){return this.free?0:n*(1-(this.m.manaSaving??0)/100)*(this.m.S2>=8?.75:1)*(this.mode===5?.7:1)*(1+this.charge)}
 payable(n:number){return this.cost(n)<=this.v.mana||this.has(61)&&this.v.health>Math.max(0,this.cost(n)-this.v.mana)*this.val(61,1,.75)}
 pay(n:number){
  const cost=this.cost(n)
  this.v.health-=Math.max(0,cost-this.v.mana)*this.val(61,1,.75)
  this.v.mana=Math.max(0,this.v.mana-cost)
 }
 recordCast(){this.progress('cast');return this.count('spells')}
 cast(p:Attack){
  if(this.free)p.raw*=1+this.val(42,.5,.625)
  p.raw*=1+this.charge*this.val(38,1.5,1.875);this.charge=0
  const n=this.recordCast()
  if(this.full(2)&&n%6===0)cycle.forEach((e,i)=>this.echo('Astral Dominion',p.raw*.5,e,i*90))
  if(this.full(10)&&n%4===0)this.counts.script=p.raw
  if(this.has(37)&&n%5===0)this.echo('Cataclysm',p.raw*this.val(37,1,1.25),p.type,250)
  if(this.has(34)){const key=this.element();p.channels={...p.channels,[key]:(p.channels?.[key]??0)+p.raw*this.val(34,.2,.25)}}
  return this.has(33)&&n%3===0
 }
 element(){return cycle[Math.floor(this.random()*6)]}
 attack(p:Attack,kind?:Shot){
  const hp=this.v.health/this.s.maxHealth,missing=Math.floor((1-hp)*10)
  const phys=p.type==='physical'
  let f=1
  if(phys){
   f+=(this.m.S1>=4?.2:0)+(this.full(8)||this.m.S15>=4?.15:0)+(this.mode===1?.5:0)+missing*this.val(8,.05,.0625)
   if(kind&&this.full(9))f+=.15
  }else if(this.full(10))f+=.15
  if(this.m.S1>=10)f+=.04*missing
  if(this.live('veil')){p.penetration=.3;f+=.6;this.until.veil=0}
  if(this.has(29))p.penetration=this.val(29,.3,.375)
  if(this.has(14)&&this.counts.counter){f+=this.val(14,1,1.25);this.counts.counter=0}
  if(this.opening&&this.has(60)&&this.counts.combo){f+=this.val(60,.5,.625);this.counts.combo=0}
  if(this.full(7)&&this.counts.chaos){p.channels={...p.channels,[this.element()]:p.raw};this.counts.chaos=0}
  if(this.full(8)&&this.counts.solar){this.echo('Solar Retribution',p.raw*.8,'fire');this.counts.solar=0}
  const scale=(e:Channel)=>e==='physical'?1:1+(this.m.S2>=6?.2:0)+(e==='earth'&&this.m.S12>=2?.2:0)+(e==='electric'&&this.m.S13>=2?.15:0)+(e==='ice'&&this.m.S14>=2?.15:0)+(e==='fire'&&this.m.S15>=4?.25:0)
  p.raw*=f*scale(p.type)
  p.channels={...p.channels}
  for(const e of elements)if(p.channels[e])p.channels[e]*=scale(e)
  if(kind==='crossbow'&&this.has(49))p.explosive=this.every('bolt',4)
  p.originX=this.x;p.final=this.final&&!kind
 }
 impact(p:Attack){
  const t=this.target
  let f=1
  if(t.rooted||t.active('slow'))f+=this.val(5,.4,.5)
  if(this.v.dummyHealth<this.a.target.maxHealth*.25)f+=this.val(7,.5,.625)
  if(this.behind)f+=this.val(9,.75,.94)
  if(t.active('poison'))f+=this.val(10,.25,.3125)+(t.active('slow')?this.val(16,.35,.44):0)
  if(this.m.S14>=4&&(t.active('slow')||t.active('frozen')))f+=.3
  if(this.has(52)&&this.counts.weak)f+=this.val(52,.6,.75)
  if(this.has(24)&&this.distance>=55)f+=this.val(24,.6,.75)
  if(this.has(28))f+=Math.min(1,Math.abs(this.a.dummyX-(p.originX??this.x))/this.val(28,300,240))
  f+=this.val(50,.1,.125)*(this.counts.mark??0)
  const share=p.hitShare??1
  p.raw=p.raw*f+share*Math.min(this.boss?tuning.bossCap:Infinity,this.a.target.maxHealth*this.val(20,.02,.025))
  if(p.final&&this.has(12))p.power=(p.power??0)+share*this.val(12,45,56)
 }
 spread(type:Channel,raw:number,dead=false,final=false){
  const first={id:'dummy',x:this.a.dummyX,y:-40,hp:dead?0:this.v.dummyHealth,armor:this.a.target.physicalDefense,poison:dead?100:0}
  const m=final?this.m:{...this.m,LT17:0,LT21:0}
  const events=propagate(m,{source:'dummy',x:this.x,y:-40,facing:this.facing,type,raw},[first,...this.nearby])
  if(events.some(e=>e.id==='dummy'))this.echo('Reverse sweep',raw*this.val(25,.6,.75),type,100)
 }
 hit(p:Attack,damage:number,critical:boolean,channels:Channels){
  if(this.nearby.length)this.spread(p.type,p.raw,false,p.final)
  const t=this.target
  this.counts.weak=0
  this.progress('hit')
  if(this.behind)this.progress('behind')
  if(Math.abs(this.a.dummyX-(p.originX??this.x))>=tuning.range)this.progress('distance')
  const elemental=elements.reduce((n,k)=>n+(channels[k]??0),0)
  if(elemental)this.progress('elemental',Math.min(damage,elemental))
  const steal=(this.m.S1>=6?.05:0)+(this.live('blood')?.1:0)+(this.mode===1?.15:0)
  this.heal(damage*steal)
  if(!this.live('rhythm'))this.counts.rhythm=0
  this.count('rhythm',5);this.start('rhythm',3000)
  if(this.has(3)){if(!this.live('break'))this.counts.break=0;this.count('break',5);this.start('break',5000)}
  if(this.has(4)&&this.every('thunder',4))this.echo('Thunder Strike',damage*this.val(4,.6,.75),'electric')
  if(this.has(6)&&critical){this.echo('Concussion',damage*this.val(6,.3,.375));t.build('trembling')}
  if(this.has(10))t.build('poison',0,false,this.val(10,0,25))
  if(this.has(16))t.build(this.every('twin',2)?'slow':'poison')
  if(this.has(13)&&this.every('hundred',5))for(let i=1;i<=3;i++)this.echo('Hundred Strikes',damage*this.val(13,.3,.375),'physical',i*80)
  if(this.has(35)&&t.meters.some(m=>m.left)&&this.ready('siphon',1000))this.heal(0,this.s.maxMana*this.val(35,.03,.0375))
  if(this.has(40)&&elemental&&this.random()<this.val(40,.25,.3125))this.echo('Elemental Resonance',elemental*.4,elements.find(e=>channels[e]))
  if(this.has(47)&&this.every('rain',6))for(let i=0;i<4;i++)this.echo('Rain of Arrows',damage*this.val(47,.25,.3125),'physical',i*110)
  if(this.has(48)&&this.random()<.25)this.echo('Spirit Arrow',damage*this.val(48,.5,.625),'physical',150)
  if(this.has(49)&&p.explosive)this.echo('Explosive Bolt',damage*this.val(49,.6,.75),'fire')
  if(this.has(50))this.count('mark',4)
  if(this.full(7)&&critical&&this.every('crit',5))this.counts.chaos=1
  if(this.full(9)){
   if(this.live('lunar')){this.echo('Lunar Hunt',damage);this.until.lunar=0}
   else if(this.every('moon',3))this.start('lunar',5000)
  }
  if(this.full(14)&&channels.ice&&this.every('ice',5)){this.ice=this.a.dummyX;this.start('winter',4000);this.counts.frost=0}
  if(this.mode===4)for(const delay of [150,300])this.echo('Shadow Requiem',damage*.35,p.type,delay)
  if(this.has(15)&&this.counts.shadow)this.echo('Shadow Dance',damage*this.val(15,.5,.625),p.type,150)
  if(!p.final)return
  this.progress('combo')
  // Consume Shadow Dance at combo exit, including recovery and misses.
  if(this.has(60))this.counts.combo=1
  if(this.has(1))this.echo('Phantom Slash',damage*this.val(1,.6,.75),'physical',110)
  if(this.has(17))this.echo('Moon Cleaver',damage*this.val(17,.6,.75),'physical',140)
  if(this.has(19))this.echo('Earthquake',damage*this.val(19,.5,.625),'earth',0,this.x,120,15,'overbalance')
  if(this.has(21))this.echo('Whirlwind',damage*this.val(21,.6,.75),'physical',0,this.x,85)
  if(this.full(15)&&this.every('dragon',3)&&this.front)this.echo('Dragon Breath',damage,'fire',0,this.x,155,0,'burn')
 }
 roll(){if(this.full(13)){this.trail=this.x;this.start('trail',2000);this.counts.spark=0}}
 tick(ms:number,player:Pick<Fighter,"x"|"facing"|"guard">){
  const old=this.mode
  if(this.live('spring'))this.heal(this.s.maxHealth*.03*Math.min(ms,this.until.spring-this.time)/1000)
  this.time+=ms
  this.x=player.x;this.facing=player.facing
  this.still=this.moving?0:this.still+ms
  this.running=this.moving&&this.st.running?this.running+ms:0
  if(player.guard!=='none')this.guard+=ms
  else{
   if(this.guard&&this.retaliate){this.echo('Retribution',this.retaliate,'physical',0,this.x,120);this.retaliate=0}
   this.guard=0
  }
  this.st.runningCost=(1-this.n('CT04')*.15)*(this.wind?.5:1)
  this.st.regenScale=(1+(this.m.stRegen??0)/100)*(this.st.value<this.st.settings.stMax*.25?1+this.val(56,1,1.25):1)
  if(this.has(52)&&this.time>=8000&&this.ready('weak',8000))this.counts.weak=1
  if((this.a.enemyTarget?.()??true)&&this.has(39)&&this.distance<150&&this.ready('satellite',2400))for(let i=0;i<3;i++)this.echo('Satellite',this.baseMagic*this.val(39,.2,.25),'electric',i*250)
  if((this.a.enemyTarget?.()??true)&&this.has(26)&&this.distance<78&&!this.counts.inside&&this.ready('zone',5000))this.echo('Guardian Zone',20*this.val(26,1,1.25))
  this.counts.inside=Number(this.distance<78)
  if(this.live('trail')&&this.ready('spark',400))this.echo('Lightning Trail',6,'electric',0,this.trail,60)
  if(this.live('winter')&&this.ready('frost',500))this.echo('Absolute Zero',3,'ice',0,this.ice,65,0,'slow')
  if(old===2){
   const elapsed= this.time-this.until.cast
   while(this.counts.pulse<6&&elapsed>=this.counts.pulse*1300){
    const e=cycle[this.counts.pulse++]
    const pulseStatus:Partial<Record<ElementId,Status>>={earth:'bind',fire:'burn',water:'wet',ice:'frozen',wind:'blind',electric:'paralyze'}
    this.echo('Genesis',this.magic,e,0,this.center.x,350,undefined,this.a.enemyTarget?pulseStatus[e]:undefined)
   }
   if(!this.mode)for(const e of cycle)this.echo('Genesis burst',this.magic*.5,e,0,this.center.x,350)
  }
  if(old===3&&!this.mode){this.echo('Fortress',this.stored,'physical',0,this.x,140,30);this.stored=0}
  if(old===5&&!this.mode)this.burst()
  this.marks=this.marks.filter(m=>m.end>this.time)
  const due=this.pending.filter(e=>e.due<=this.time)
  this.pending=this.pending.filter(e=>e.due>this.time)
  for(const e of due){
   if(!this.v.health)break
   this.marks.push({x:e.x,source:e.source,end:this.time+300,type:e.type})
   const dy=e.source.startsWith('Genesis')?this.center.y+40:0
   if(this.a.enemyTarget){
    if(this.a.enemyTarget()&&Math.hypot(this.a.dummyX-e.x,dy)<=e.radius)this.emit(e)
    continue
   }
   if(Number.isFinite(e.radius)){
    for(const target of this.a.enemies.list){
     if(!target.alive||Math.hypot(target.x-e.x,dy)>e.radius)continue
     this.a.enemies.damage(target,{id:0,owner:'player',type:e.type,raw:e.amount,power:e.push,secondary:e.source,hit:new Set()},'fist',e.x)
     if(target.alive&&e.status&&this.a.enemies.incoming)target.effects.build(e.status)
    }
   }
   if(this.a.enemies.dummy&&Math.hypot(this.a.dummyX-e.x,dy)<=e.radius)this.emit(e)
  }
 }
}
