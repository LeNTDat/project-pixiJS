import {characterSize} from './characterSize'
import {Container,Graphics,Sprite} from 'pixi.js'
import type {PowerState} from './powers'
const hues={earth:0xd3a361,fire:0xff5846,water:0x428bff,ice:0x86efff,wind:0x87ebad,electric:0xc197ff,physical:0xffdda0}
const spectrum=Object.values(hues).slice(0,6)

export function resonanceView(rig:Container,p:PowerState){
 const root=new Container(),g=new Graphics()
 const clones=[new Container(),new Container()]
 root.addChild(...clones,g)
 const capture=()=>({time:p.time,x:rig.x,y:rig.y,scale:rig.scale.x,parts:rig.children.filter(c=>c.visible&&c instanceof Sprite).map(c=>{
  const s=c as Sprite
  return {texture:s.texture,x:s.x,y:s.y,rotation:s.rotation,ax:s.anchor.x,ay:s.anchor.y,px:s.pivot.x,py:s.pivot.y,sx:s.scale.x,sy:s.scale.y}
 })})
 const history:ReturnType<typeof capture>[]=[]
 function replay(scale:number){
  const active=p.mode===4&&p.v.health>0
  if(active){
   history.push(capture())
   while(history.length>1&&history[1].time<p.time-325)history.shift()
  }else history.length=0
  clones.forEach((c,i)=>{
   const frame=history.slice().reverse().find(f=>f.time<=p.time-150*(i+1))??history[0]
   c.visible=!!frame
   if(!frame)return
   c.position.set(frame.x+(i?1:-1)*29*scale,frame.y);c.scale.set(frame.scale,scale);c.pivot.set(...characterSize.ground)
   c.alpha=.58
   while(c.children.length<frame.parts.length)c.addChild(new Sprite())
   c.children.forEach((child,j)=>{
    const s=child as Sprite,a=frame.parts[j];s.visible=!!a
    if(!a)return
    s.texture=a.texture;s.position.set(a.x,a.y);s.anchor.set(a.ax,a.ay);s.rotation=a.rotation
    s.pivot.set(a.px,a.py);s.scale.set(a.sx,a.sy);s.tint=i?0x8051ce:0x492281
   })
  })
 }
 function draw(width:number,ground:number,scale:number){
  if(p.mode===1&&p.live('kneel'))rig.scale.y=scale*(.68+.32*(1-(p.until.kneel-p.time)/500))
  replay(scale)
  g.clear();g.position.set(width/2,ground);g.scale.set(scale)
  drawResonance(g,p,(rig.y-ground)/scale-45)
 }
 return {root,draw}
}

export function drawResonance(g:Graphics,p:PowerState,y:number){
  const t=p.time/1000,x=p.x
  const box=(u:number,v:number,w:number,h:number,color:number,alpha=1)=>g.rect(Math.round(u),Math.round(v),w,h).fill({color,alpha})
  function crystal(u:number,v:number,color:number){
   for(let i=-6;i<=6;i++){const a=4-Math.ceil(Math.abs(i)*.6);box(u-a,v+i,2*a+1,1,color)}
   box(u-1,v-3,2,4,0xffffff)
  }
  function ring(u:number,v:number,r:number,color:number,k=.25){
   for(let j=0;j<80;j++){const a=j*Math.PI/40;box(u+r*Math.cos(a),v+r*k*Math.sin(a),2,2,color,.8)}
  }
  if(p.mode===1){
   ring(x,0,35,0xff3146)
   for(let i=0;i<18;i++)box(x+Math.cos(i*12+t)*25,y+43-((t*36+i*13)%90),2,3,0xfa3451)
   for(let i=-2;i<=2;i++)box(x+i*5,y-61+Math.abs(i),3,8-Math.abs(i),0xffb451)
   box(x-10,y-54,23,3,0xff5247)
  }
  if(p.mode===2||p.mode===5||p.has(39)){
   const genesis=p.mode===2,ward=p.mode===5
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
  if(p.fortress){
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
