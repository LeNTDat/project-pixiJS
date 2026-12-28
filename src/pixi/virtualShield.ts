import {Container,Graphics} from 'pixi.js'
import {characterSize} from './characterSize'

const smooth=(x:number)=>{
 const t=Math.max(0,Math.min(1,x))
 return t*t*(3-2*t)
}

export function virtualShield(){
 const root=new Container()
 const h=Math.round(characterSize.height*.57)
 const panel=new Graphics().moveTo(0,-h)
   .quadraticCurveTo(30,0,0,h).quadraticCurveTo(8,0,0,-h)
   .closePath().fill(0xd8dfe6)
 const rim=new Graphics().moveTo(0,-h).quadraticCurveTo(30,0,0,h)
   .stroke({color:0xf6fafc,width:1.5})
 const spark=new Graphics().poly([-10,0,-2,-2,0,-12,2,-2,10,0,2,2,0,12,-2,2])
   .fill(0xffffff)
 root.addChild(panel,rim,spark)
 root.visible=false
 let level:number|undefined
 let start=0,end=Infinity,hit=false,perfect=false
 function clear(){root.visible=false}
 function begin(now:number){
  level=undefined
  start=now;end=Infinity;hit=perfect=false
  root.visible=true
  root.alpha=0
 }
 function finish(now:number,strong?:boolean,offset=0){
  end=now
  hit=strong!==undefined
  perfect=!!strong
  const y=Math.round(Math.max(-h+8,Math.min(h-8,offset+h-44)))
  spark.position.set(Math.round(15*(1-y*y/(h*h))),y)
  spark.scale.set(perfect?1.25:.85)
 }
 function draw(now:number,x:number,y:number,scale:number,facing:number,edge:number,poseLevel?:number){
  if(!root.visible)return
  // Keep the last rendered level if a counter interrupts the lift.
  if(poseLevel!==undefined)level=poseLevel
  const lowering=level!==undefined&&level<1
  if(hit&&lowering&&poseLevel!==undefined)end=now
  const age=Math.max(0,now-end)
  // Hold the peak through the first impact pose, even on a slow render tick.
  const fade=1-smooth(hit?(age-65)/175:age/125)
  if(!fade){clear();return}
  root.alpha=fade*(level??(hit?1:smooth((now-start)/95)))
  const pulse=hit&&!lowering?1-smooth((age-65)/140):0
  panel.alpha=.2+pulse*(perfect?.4:.28)
  rim.alpha=.48+pulse*(perfect?.52:.3)
  spark.alpha=pulse*(perfect?1:.8)
  root.scale.set(facing*scale,scale)
  root.position.set(Math.round(x+facing*scale*(Math.max(42,edge)+6)),Math.round(y-h*scale))
 }
 return {root,begin,finish,draw,clear}
}
