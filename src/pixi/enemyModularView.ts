import {Assets,Container,Graphics,Rectangle,Sprite,Texture} from 'pixi.js'
import {armorCells,armorTexture,artwork} from './armor'
import {loadStrips} from './gearTextures'
import {baseKey,equipment,instance,slots,mainSlot,offSlot,type Inventory} from './inventory'
import type {Enemy} from './enemies'
import type {ItemInstance} from './equipmentData'
import standard from '../assets/standard/rig.json'
import royal from '../assets/sets/royal.json'
import greatSword from '../assets/greatsword/rig.json'
import bladesUrl from '../assets/greatsword/blades.png'
import royalUrl from '../assets/sets/royal.png'
import setAttachments from '../assets/sets/attachments.json'

type Point=number[]
type Skeleton={
 head:Point;shoulder:Point;hip:Point;back:Point;main:Point;off:Point;angle:number;
 feet:Record<string,Point>;knees:Record<string,Point>;arms:Record<string,Point[]>
}
type Mount={asset:string;grip:Point;angle:number;scale:number}
type Recipe={skeleton?:Skeleton;mounts?:Mount[];projectileOrigin?:Point}
type Clip={ms:number[];poses:Recipe[];sheets:{file:string;first:number;count:number;trim?:number[]}[]}
type Atlas={width:number;height:number;anchor:Point;states:Record<string,Clip>}
type PoseFrame={body:Texture;gripLayer?:Texture;trim:Point;deathAlpha:number;phase:number;motion:string;hasMounts:boolean;rig:Skeleton;mounts:Mount[];anchor:Point;width:number;height:number}
const manifests=import.meta.glob<Record<string,Atlas>>('../assets/enemy-modular/*.json',{eager:true,import:'default'})
const atlases=Object.assign({},...Object.values(manifests)) as Record<string,Atlas>
const urls=import.meta.glob<string>('../assets/enemy-modular/*.png',{eager:true,import:'default',query:'?url&no-inline'})
const bodies=new Map<string,Promise<void>>()
const frames=new Map<string,Map<string,(PoseFrame|undefined)[]>>()
const gear:Record<string,Texture>={}
const textures=new Map<string,Texture>()
const setIcons=import.meta.glob<string>("../assets/inventory/item-set*.png",{eager:true,import:"default",query:"?url"})
const offArt:Record<string,Texture>={}
const authoredSets:Record<string,{palette:string}>=setAttachments
const sheets=new Map<number,Texture>()
const gearLoads=new Map<string,Promise<void>>()
const material=standard.names
const royalCells:Record<string,number[]>=royal
const standardRows:Record<string,{w:number;h:number;grip:number[]}>=standard.rows

function cell(id:number,name:string){
 const row=id<=2?royalCells[id+'_'+name]:armorCells[id]?.[name]
 const source=sheets.get(id<=2?0:id)
 if(!row||!source)return
 return {texture:crop('armor/'+id+'/'+name,source,row),pivot:row[4]<0?[row[2]/2,row[3]/2]:row.slice(4)}
}
function crop(key:string,source:Texture,rect:number[]){
 let texture=textures.get(key)
 if(!texture){
  texture=new Texture({source:source.source,frame:new Rectangle(rect[0],rect[1],rect[2],rect[3])})
  textures.set(key,texture)
 }
 return texture
}
function equipTexture(it:ItemInstance,key:string):Piece|undefined{
 const set=Number(it.set?.id)
 if(set===1||set===2){
  const special=cell(set,key==='shield'||key==='orb'?key:'main')
  if(special)return special
 }
 const icon=offArt[it.definition]
 if(icon)return {texture:icon,pivot:[icon.width/2,icon.height/2],size:Math.max(standardRows[key].w,standardRows[key].h)/icon.width}
 const row=material.indexOf(it.material)
 if(key==='melee_2h'&&gear.blades){
  return {texture:crop('blade/'+(set===15?6:row),gear.blades,[0,(set===15?6:row)*32,96,32]),pivot:greatSword.grip}
 }
 const source=gear['standard/'+key],spec=standardRows[key]
 if(!source||!spec||row<0)return
 const sourceFrame=crop(key+'/'+row,source,[row*spec.w,0,spec.w,spec.h])
 const palette=authoredSets[it.definition]?.palette
 if(!palette)return {texture:sourceFrame,pivot:spec.grip}
 // The same palette rules as the legacy Player wardrobe for Set weapons
 // without a separately authored worn strip. The material geometry is retained.
 const cacheKey='set/'+it.definition+'/'+row
 let texture=textures.get(cacheKey)
 if(!texture){
  const canvas=document.createElement('canvas')
  canvas.width=spec.w;canvas.height=spec.h
  const ctx=canvas.getContext('2d')!
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(source.source.resource as CanvasImageSource,row*spec.w,0,spec.w,spec.h,0,0,spec.w,spec.h)
  const pixels=ctx.getImageData(0,0,spec.w,spec.h),colors=palette.split(' ').map(hex=>parseInt(hex,16))
  for(let y=0;y<spec.h;y++)for(let x=0;x<spec.w;x++){
   const i=4*(y*spec.w+x),r=pixels.data[i],g=pixels.data[i+1]
   if(!pixels.data[i+3]||r<46&&g<48)continue
   const n=r+g
   const step=n>405?5:n>320?4:n>230?3:n>160?2:1
   const rgb=colors[(x+y)%13<2&&step>=2?4:step]
   pixels.data[i]=rgb>>16;pixels.data[i+1]=(rgb>>8)&255;pixels.data[i+2]=rgb&255
  }
  ctx.putImageData(pixels,0,0)
  texture=Texture.from(canvas);texture.source.scaleMode='nearest';textures.set(cacheKey,texture)
 }
 return {texture,pivot:spec.grip}
}
function once(key:string,load:()=>Promise<void>){
 let task=gearLoads.get(key)
 if(!task){
  task=load().catch(error=>{gearLoads.delete(key);throw error})
  gearLoads.set(key,task)
 }
 return task
}
export const visualPreview=new WeakMap<Enemy,{inv:Inventory;frame?:number;action?:string;facing?:number;anchors?:boolean;pose?:{key:string;action:string;count:number};visual?:ReturnType<Enemy["visualLoadout"]>}>()
export function loadEnemyGear(inv:Inventory){
 const kit=equipment(inv)
 const jobs:Promise<void>[]=[]
 for(const slot of slots){
  if(slot==='Main hand'||slot==='Off-hand'||slot==='Ring 1'||slot==='Ring 2'||slot==='Seal'||slot==='Necklace')continue
  const id=artwork(kit,slot)
  if(id>2)jobs.push(once('armor/'+id,async()=>{sheets.set(id,await armorTexture(id))}))
 }
 const needRoyal=inv.items.some(i=>i.set?.id==='1'||i.set?.id==='2')
 if(needRoyal)jobs.push(once('royal',async()=>{
  const t=await Assets.load<Texture>(royalUrl)
  t.source.scaleMode='nearest';sheets.set(0,t)
 }))
 const weapons=[instance(inv,mainSlot),instance(inv,offSlot)].flatMap(it=>it?[baseKey(it.definition)]:[])
 for(const key of weapons){
  if(key==='melee_2h')jobs.push(once('blades',async()=>{
   gear.blades=await Assets.load<Texture>(bladesUrl);gear.blades.source.scaleMode='nearest'
  }))
  else jobs.push(once(key,()=>loadStrips(gear,[key])))
 }
 const off=instance(inv,offSlot)
 if(off&&off.set&&Number(off.set.id)>2){
  const url=setIcons['../assets/inventory/item-'+off.definition+'.png']
  if(url)jobs.push(once('off/'+off.definition,async()=>{
   const t=await Assets.load<Texture>(url);t.source.scaleMode='nearest';offArt[off.definition]=t
  }))
 }
 return Promise.all(jobs).then(()=>{
  for(const item of [instance(inv,mainSlot),off])if(item)equipTexture(item,baseKey(item.definition))
 })
}

export function hasModularBody(key:string){return !!atlases[key]}
export function loadModularBody(key:string){
 const atlas=atlases[key]
 if(!atlas)return Promise.resolve()
 const cached=bodies.get(key)
 if(cached)return cached
 const result=new Map<string,(PoseFrame|undefined)[]>()
 const job=Promise.all(Object.entries(atlas.states).map(async([action,clip])=>{
  const list: (PoseFrame|undefined)[]=[]
  for(const sheet of clip.sheets){
   const url=urls['../assets/enemy-modular/'+key+'-'+sheet.file]
   if(!url)continue
   const t=await Assets.load<Texture>(url)
   t.source.scaleMode='nearest'
   for(let i=0;i<sheet.count;i++){
    const index=sheet.first+i-1
    const info=clip.poses[index]
    if(!info?.skeleton)continue
    const [x,y,width,height]=sheet.trim??[0,0,atlas.width,atlas.height]
    list[index]={body:new Texture({source:t.source,frame:new Rectangle(i*width,0,width,height)}),
     gripLayer:sheet.trim?new Texture({source:t.source,frame:new Rectangle(i*width,height,width,height)}):undefined,
     trim:[x,y],deathAlpha:action==="death"?Math.min(1,(1-index/Math.max(1,clip.ms.length-1))/.3):1,
     phase:index/Math.max(1,clip.ms.length-1),motion:action,hasMounts:!!info.mounts,rig:info.skeleton,mounts:info.mounts??[],anchor:atlas.anchor,width,height}
   }
  }
  result.set(action,list)
 })).then(()=>{frames.set(key,result)}).catch(error=>{bodies.delete(key);throw error})
 bodies.set(key,job)
 return job
}

export function modularFrame(key:string,action:string,index:number,count:number|undefined){
 const poses=frames.get(key)
 const list=action?poses?.get(action):poses?.values().next().value
 if(list&&list.length===count)return list[index]
}

type Piece={texture:Texture;pivot:number[];size?:number}
const angle=(a:Point,b:Point)=>Math.atan2(b[1]-a[1],b[0]-a[0])
const distance=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const rounded=(p:Point)=>p.map(Math.round)

export function modularEnemyView(parent:Container){
 const root=new Container()
 const body=new Sprite(),gripLayer=new Sprite(),debug=new Graphics(),helmetMask=new Graphics()
 const back=new Container(),front=new Container()
 parent.addChild(root)
 root.addChild(back,body,front,debug)
 front.sortableChildren=true
 gripLayer.zIndex=50
 front.addChild(gripLayer,helmetMask)
 const parts=new Map<string,Sprite>()
 let lastFrame:PoseFrame|undefined,lastInv:Inventory|undefined,lastItems:ItemInstance[]|undefined,lastHolster:boolean|undefined
 let eq:ReturnType<typeof equipment>|undefined
 let lastDebug:PoseFrame|undefined
 const fitted=(layer:Container,key:string,piece:Piece|undefined,anchor:Point,w?:number,h?:number,rotation=0,scale=1)=>{
  if(!piece)return
  let sprite=parts.get(key)
  if(!sprite){
   sprite=new Sprite()
   const depth=key.endsWith('Glove')?60:key==='main'||key==='paired'||key==='off'?40:
    key==='farShoulder'?15:key.endsWith('Shoulder')||key.endsWith('Bracer')?30:key==='helmet'?25:key==='chest'||key==='belt'?20:10
   sprite.zIndex=depth
   if(key==='helmet')sprite.mask=helmetMask
   parts.set(key,sprite);layer.addChild(sprite)
  }
  sprite.visible=true
  sprite.texture=piece.texture
  sprite.anchor.set(piece.pivot[0]/piece.texture.width,piece.pivot[1]/piece.texture.height)
  sprite.position.set(...rounded(anchor) as [number,number])
  sprite.scale.set(w===undefined?scale:w/piece.texture.width,h===undefined?scale:h/piece.texture.height)
  sprite.rotation=rotation
 }
 function update(e:Enemy,f:PoseFrame,inv:Inventory,holster:boolean,tint:number,alpha:number,facing=e.facing,anchors=false){
  root.visible=true
  root.position.set(Math.round(e.x),0)
  root.scale.set(facing,1)
  root.alpha=alpha
  root.tint=tint
  if(anchors&&lastDebug!==f){
   debug.clear()
   for(const point of [f.rig.head,f.rig.shoulder,f.rig.hip,f.rig.main,f.rig.off,...Object.values(f.rig.feet),...Object.values(f.rig.knees)]){
    debug.circle(point[0]-f.anchor[0],point[1]-f.anchor[1],2).fill({color:0xffdd57})
   }
   debug.circle(0,0,2).fill({color:0x52e6ff})
   lastDebug=f
  }
  debug.visible=anchors
  if(lastFrame===f&&lastInv===inv&&lastItems===inv.items&&lastHolster===holster)return
  if(lastInv!==inv||lastItems!==inv.items||!eq)eq=equipment({...inv})
  lastFrame=f;lastInv=inv;lastItems=inv.items;lastHolster=holster
  for(const sprite of parts.values())sprite.visible=false
  const p=f.rig,big=e.config.species==='Orc',s=big?1.78:1
  const a=(point:Point)=>[point[0]-f.anchor[0],point[1]-f.anchor[1]]
  body.texture=f.body
  body.anchor.set((f.anchor[0]-f.trim[0])/f.width,(f.anchor[1]-f.trim[1])/f.height)
  gripLayer.visible=!!f.gripLayer
  if(f.gripLayer){gripLayer.texture=f.gripLayer;gripLayer.anchor.copyFrom(body.anchor)}
  const chest=artwork(eq,'Chest'),head=artwork(eq,'Head'),hands=artwork(eq,'Hands'),legs=artwork(eq,'Legs'),feet=artwork(eq,'Feet')
  back.alpha=f.deathAlpha
  front.alpha=f.deathAlpha
  const wave=Math.round(2*Math.sin(2*Math.PI*f.phase))
  if(chest===1||chest===2)fitted(back,'cape',cell(chest,'cape0w'+wave),a(p.back),30*s,39*s)
  if(chest===2)fitted(front,'robe',cell(chest,'robe0w'+wave),a(p.hip),25*s,20*s)
  const off=holster?undefined:instance(inv,offSlot)
  const main=holster?undefined:instance(inv,mainSlot)
  const offKey=off&&baseKey(off.definition)
  const mainKey=main&&baseKey(main.definition)
  const weapon=(where:Container,part:string,it:ItemInstance,key:string,pt:Point,rotation:number,mount?:Mount)=>{
   const z=mount?.scale??(big?1.15:.78)*(key==='dagger'||key==='dual_dagger'?(big?1.27:1.53):1)
   const grip=mount?.grip??(key==='orb'?[pt[0],pt[1]-12*z]:pt)
   const piece=equipTexture(it,key)
   fitted(where,part,piece,a(grip),undefined,undefined,mount?.angle??rotation,z*(piece?.size??1))
  }
  if(off&&offKey&&(offKey==='arrow_quiver'||offKey==='bolt_quiver')){
   weapon(back,'quiver',off,offKey,[p.back[0]-4*s,p.back[1]+6*s],.36,f.mounts.find(m=>m.asset===offKey))
  }
  for(const near of [false,true]){
   const side=near?'Near':'Far',label=near?'near':'far'
   const foot=p.feet[side+' leg'],knee=p.knees[side+' leg']
   const arm=p.arms[side+' arm']
   if(foot&&knee){
    const gait=f.motion==='walk'||f.motion==='run'?f.motion+((Math.round(f.phase*7)+(near?0:4))%8):'idle0'
    fitted(front,label+'Leg',cell(legs,label+'Leg-'+gait)??cell(legs,label+'Leg-idle0'),a(knee),big?20:9,15*s,angle(knee,foot)-Math.PI/2)
    fitted(front,label+'Boot',cell(feet,label+'Boot-'+gait)??cell(feet,label+'Boot-idle0'),a([foot[0]+2*s,foot[1]-4*s]),(big?16:14)*s,9*s,
     f.motion==='death'?angle(knee,foot)-Math.PI/2:0)
   }
   if(arm){
    const [shoulder,elbow,hand]=arm
    fitted(front,label+'Shoulder',cell(chest,'shoulder'),a(shoulder),big?32:10,big?28:9)
    fitted(front,label+'Bracer',cell(hands,near?'sleeve':'farSleeve'),a(elbow),distance(elbow,hand)+4*s,big?21:8,angle(elbow,hand))
   }
  }
  fitted(front,'chest',cell(chest,'torso'),a([p.shoulder[0],p.shoulder[1]+2*s]),(big?22:8)*2.1,28*s,angle(p.shoulder,p.hip)-Math.PI/2)
  fitted(front,'belt',cell(chest,'belt'),a(p.hip),(big?22:8)*1.8,10*s)
  const helmetAnchor=a([p.head[0],p.head[1]+(big?10:6)])
  const helmetAngle=f.motion==='death'?angle(p.shoulder,p.hip)-Math.PI/2:0
  fitted(front,'helmet',cell(head,'helm'),helmetAnchor,big?45:26,big?39:23,helmetAngle)
  helmetMask.clear()
  if(head){
   helmetMask.position.set(helmetAnchor[0],helmetAnchor[1])
   helmetMask.rotation=helmetAngle
   helmetMask.rect(-60,-60,120,59).rect(-60,-1,big?51:55,big?11:7).fill(0xffffff)
  }
  if(off&&offKey&&!offKey.endsWith('_quiver'))weapon(front,'off',off,offKey,p.off,0,f.mounts.find(m=>m.asset===offKey))
  if(main&&mainKey){
   const matching=f.mounts.filter(m=>m.asset===mainKey)
   if(mainKey!=='shuriken'||matching.length||!f.hasMounts)weapon(mainKey==='melee_2h'&&!f.hasMounts?back:front,'main',main,mainKey,p.main,p.angle,matching.at(-1))
   if(mainKey==='dual_dagger'||mainKey==='cestus')weapon(front,'paired',main,mainKey,p.off,-.36,matching.length>1?matching[0]:undefined)
  }
  fitted(front,'nearGlove',cell(hands,'glove'),a(p.main),10*s,8*s)
  fitted(front,'farGlove',cell(hands,'farGlove'),a(p.off),10*s,8*s)
 }
 return {root,update,destroy:()=>root.destroy({children:true})}
}
