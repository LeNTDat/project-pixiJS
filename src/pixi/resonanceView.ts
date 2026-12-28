import {powers} from './content'
import {Container,Graphics,Sprite,Texture} from 'pixi.js'
import type {PowerState} from './powers'
const hues={earth:0xd3a361,fire:0xff5846,water:0x428bff,ice:0x86efff,wind:0x87ebad,electric:0xc197ff,physical:0xffdda0}
const spectrum=Object.values(hues).slice(0,6)

export function resonanceView(rig:Container,p:PowerState){
 const root=new Container(),g=new Graphics()
 root.addChild(g)
 const aura=new Container()
 const colors={hybrid:0xc783ff,offensive:0xff4952,defensive:0x529cff}
 const dots=Array.from({length:192},(_,i)=>{
  const dot=aura.addChild(new Sprite())
  dot.texture=Texture.WHITE
  dot.width=dot.height=1
  const angle=i*Math.PI/96
  return {dot,angle,x:Math.cos(angle),y:Math.sin(angle)}
 })
 let since=0,mode=0
 function draw(width:number,ground:number,scale:number){
  if(p.mode===1&&p.live('kneel'))rig.scale.y=scale*(.68+.32*(1-(p.until.kneel-p.time)/500))
  const id=p.v.health?p.mode:0
  if(mode!==id){mode=id;since=p.time}
  aura.visible=!!id
  if(id){
   const phase=p.time*.005
   const size=Math.sin(Math.PI*.5*Math.min(1,(p.time-since)/180,Math.max(0,p.until['R'+id]-p.time)/240))
   aura.position.set(Math.round(width/2+p.x*scale),Math.round(ground))
   aura.scale.set(scale)
   aura.alpha=size*(.68+.08*Math.sin(phase))
   aura.tint=colors[powers[id-1].auraType]
   for(const d of dots){
    const ripple=Math.sin(6*d.angle-phase)
    d.dot.position.set(Math.round(size*(29+1.5*ripple)*d.x),Math.round(size*(7*d.y+1.3*ripple)))
   }
  }
  g.clear();g.position.set(width/2,ground);g.scale.set(scale)
  drawResonance(g,p,(rig.y-ground)/scale-45,true)
 }
 return {root,draw,aura}
}

export function drawResonance(g:Graphics,p:PowerState,y:number,player=false){
  const t=p.time/1000,x=p.x
  const box=(u:number,v:number,w:number,h:number,color:number,alpha=1)=>g.rect(Math.round(u),Math.round(v),w,h).fill({color,alpha})
  function crystal(u:number,v:number,color:number){
   for(let i=-6;i<=6;i++){const a=4-Math.ceil(Math.abs(i)*.6);box(u-a,v+i,2*a+1,1,color)}
   box(u-1,v-3,2,4,0xffffff)
  }
  function ring(u:number,v:number,r:number,color:number,k=.25){
   for(let j=0;j<80;j++){const a=j*Math.PI/40;box(u+r*Math.cos(a),v+r*k*Math.sin(a),2,2,color,.8)}
  }
  if(!player&&p.mode===1){
   ring(x,0,35,0xff3146)
   for(let i=0;i<18;i++)box(x+Math.cos(i*12+t)*25,y+43-((t*36+i*13)%90),2,3,0xfa3451)
   for(let i=-2;i<=2;i++)box(x+i*5,y-61+Math.abs(i),3,8-Math.abs(i),0xffb451)
   box(x-10,y-54,23,3,0xff5247)
  }
  if(p.mode===2||(!player&&p.mode===5)||p.has(39)){
   const genesis=p.mode===2,ward=!player&&p.mode===5
   const u=genesis?p.center.x:x,v=genesis?p.center.y:y,r=genesis?Math.min(92,(p.until.R2-p.time)*.13):43
   if(ward){g.circle(u,v,51).fill({color:0x68ddff,alpha:.15});ring(u,v,51,0x81eeff,1)}
   const n=genesis||ward?6:3
   for(let i=0;i<n;i++){
    const a=t+i*Math.PI*2/n,h=u+Math.cos(a)*r,b=v+Math.sin(a)*r*.45
    if(genesis)ring(h,b+14,22,spectrum[i])
    if(ward&&p.live((['earth','fire','water','ice','wind','electric'] as const)[i]))ring(h,b,10,spectrum[i],1)
    crystal(h,b,spectrum[i])
   }
  }
  if(!player&&p.fortress){
   ring(x,0,43,0xefba52)
   for(let i=0;i<8;i++){
    const u=x+Math.cos(i*Math.PI/4)*21
    box(u,y-25+i*5,7,17,0x9eaccc,.58);box(u,y-25+i*5,2,17,0xffdb69)
   }
  }
  if(p.live('trail'))for(let i=-50;i<50;i+=4)box(p.trail+i,-4+Math.sin(i+t*20)*4,4,3,0x86dfff)
  if(p.live('winter'))ring(p.ice,0,65,hues.ice)
  for(const mark of p.marks){
   const r=(300+ p.time-mark.end)/6
   ring(mark.x,-32,r,hues[mark.type],.7)
   if(mark.source==='Thunder Strike')for(let i=0;i<40;i++)box(mark.x+Math.sin(i*.4)*6,-32-i*4,4,5,0xf5eaff)
  }
}
