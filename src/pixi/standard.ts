import {Rectangle,Sprite,Texture,type Container} from 'pixi.js'
import rig from '../assets/standard/rig.json'
import type {Equipment,Pose} from './combat'
import {rotate} from './aim'

type Key=keyof typeof rig.rows
const cells=new WeakMap<Texture,Map<number,Texture>>()
export function standardCell(gear:Record<string,Texture>,id:Key,material:string){
 const strip=gear['standard/'+id],{w,h}=rig.rows[id]
 if(!cells.has(strip))cells.set(strip,new Map())
 const cache=cells.get(strip)!,n=rig.names.indexOf(material)
 if(!cache.has(n))cache.set(n,new Texture({source:strip.source,frame:new Rectangle(n*w,0,w,h)}))
 return cache.get(n)!
}
function mount(gear:Record<string,Texture>,s:Sprite,id:Key,material:string,definition?:string){
 const authored=definition&&gear['standard/'+definition]
 s.texture=authored||standardCell(gear,id,material)
 const [x,y]=rig.rows[id].pivot
 s.anchor.set(0);s.pivot.set(x,y)
}
export function fittings(gear:Record<string,Texture>,root:Container,weapon:Sprite,off:Sprite,glove:Sprite){
 const pack=new Sprite(),string=new Sprite()
 root.addChildAt(pack,0)
 root.addChild(string)
 const strings=new Map<string,Texture>()
 function reset(){
  pack.visible=string.visible=false
 }
 function drawn(p:Pose,loaded:boolean,release:boolean){
  const x=release?-2:p.main[0]-p.off[0],y=release?0:p.main[1]-p.off[1]
  const key=[x,y,loaded].join('/')
  if(!strings.has(key)){
   const c=document.createElement('canvas')
   c.width=64;c.height=52
   const ctx=c.getContext('2d')!
   ctx.fillStyle='#ecd8b6'
   for(const sign of [-1,1])for(let j=0;j<=48;j++){
    const t=j/48
    ctx.fillRect(40+Math.round(x*(1-t)-2*t),26+Math.round(y*(1-t)+sign*24*t),1,1)
   }
   if(loaded){
    ctx.fillStyle='#96603c';ctx.fillRect(40+x,26,4-x,1)
    ctx.fillStyle='#e0efff';ctx.fillRect(41,25,2,3);ctx.fillRect(43,26,1,1)
   }
   const tex=Texture.from(c);tex.source.scaleMode='nearest';strings.set(key,tex)
  }
  string.texture=strings.get(key)!;string.visible=true
  string.pivot.set(40,26);string.position.copyFrom(weapon.position);string.rotation=weapon.rotation
 }
 function apply(kit:Equipment,p:Pose,dx=0,dy=0,aim=0,action:string|null=null,roll=false,locomotion=false){
  const {main,off:guard,quiver}=kit.standard??{}
  const packType=kit.main==='bow'?'arrow_quiver':'bolt_quiver'
  const packDefinition=kit.layers?.Quiver
  const authoredPack=locomotion&&packDefinition&&gear['standard/'+packDefinition]
  if(authoredPack||quiver&&gear['standard/'+packType]){
   pack.visible=true
   mount(gear,pack,packType,quiver??'Iron',packDefinition)
   pack.position.set(p.shoulder[0]+dx-11,p.shoulder[1]+dy+6)
   pack.rotation=roll?weapon.rotation:-.45
  }
  if(guard&&off.visible&&kit.off!=='none'&&gear['standard/'+kit.off]){
   const lift=off.pivot.y
   mount(gear,off,kit.off,guard,kit.layers?.['Off-hand'])
   if(roll)off.pivot.y+=lift
  }
  if(!main||!gear['standard/'+kit.main]||!weapon.visible||!Object.hasOwn(rig.rows,kit.main))return
  const id=kit.main as Key
  if(!roll&&['hammer','mace','axe','dagger','dual_dagger','cestus','great_hammer','great_axe','spear','polearm','staff_1h','shuriken'].includes(id)){
   mount(gear,weapon,id,main)
  }else if(roll){
   // Preserve the existing tuck transform around the stowed attachment.
   mount(gear,weapon,id,main)
   if(id==='melee_1h'||id==='wand')weapon.rotation-=.9
   if(id==='staff')weapon.rotation-=Math.PI/2
  }else{
   const grip=id==='bow'?p.off:p.main
   const [x,y]=rotate(grip,p.shoulder,aim)
   weapon.position.set(x+dx,y+dy)
   const tip=p.spell??p.impact
   weapon.rotation=aim+(tip?Math.atan2(tip[1]-grip[1],tip[0]-grip[0]):0)
   mount(gear,weapon,id,main)
  }
  if(glove.visible&&(id==='dual_dagger'||id==='cestus'))mount(gear,glove,id,main)
  if(id==='bow')drawn(p,!roll&&action!=='bow_release',roll||action==='bow_release')
 }
 function moveCarry(kit:Equipment,dx:number,dy:number,lean:number){
  const definition=kit.layers?.['Off-hand']
  if(off.visible&&kit.off!=='none'&&definition&&gear['standard/'+definition])
   mount(gear,off,kit.off,kit.standard?.off??'Iron',definition)
  if(pack.visible){pack.position.set(pack.x+dx,pack.y+dy);pack.rotation+=lean}
  if(string.visible)string.position.copyFrom(weapon.position)
 }
 return {apply,reset,moveCarry,dispose(){strings.forEach(t=>t.destroy(true));strings.clear()}}
}

