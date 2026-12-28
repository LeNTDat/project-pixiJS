import {characterSize} from './characterSize'
import {armorCells,artwork} from './armor'
import {Container,Rectangle,Sprite,Texture} from 'pixi.js'
import cells from '../assets/sets/royal.json'
import shoulders from '../assets/characters/combat/shoulders.json'
import hips from '../assets/characters/combat/hips.json'
import type {Equipment,Pose} from './combat'
import {armorWave,bootFitting,limbFit,segmentAngle,segmentRows,type ArmorGait,type ArmorPose,type ArmorSide} from './armorLocomotion'
import armFittings from '../assets/characters/locomotion-v2/arm-fittings.json'
import type {BodyProjection} from './armorCoverage'

type Movement=keyof typeof shoulders
type Point=number[]
type ArmFit={shoulder:Point,elbow:Point,wrist:Point,hand:Point}
const authoredArms:Record<string,Partial<Record<ArmorSide,ArmFit>>>=armFittings
const spin=[22,63,105,160,215,267,348,360]
const tuckedHead=[[62,29],[77,59],[73,80],[50,79],[28,79],[23,79],[41,33],[49,20]]
const track:Record<string,number[]>={
 idle:[0,-1,-2,-1],walk:[0,1,2,1,0,-1,-2,-1],run:[-2,0,2,1,-1,0,2,0]
}
function gait(motion:string,i:number,far:boolean){
 if(motion==='walk'||motion==='run')return motion+((i+(far?4:0))%8)
 if(motion==='jump_air'||motion==='jump_fall'&&!i||motion==='jump_up'&&i)return 'air'+Number(far)
 if(motion==='jump_start'||motion==='jump_land')return 'crouch'+Number(far)
 if(motion.startsWith('turn_')&&i===1)return 'turn'+Number(far)
 const reverse=motion==='turn_left'&&i===2||motion==='turn_right'&&i===0
 return 'idle'+Number(reverse?!far:far)
}
export function royalView(root:Container,icons:Record<string,Texture>,body:Sprite,near:Sprite,far:Sprite,weapon:Sprite,off:Sprite){
 const layers=new Map<string,Sprite>(),textures=new Map<string,Texture>()
 const carryArms:Partial<Record<ArmorSide,{shoulder:Point,elbow:Point,hand:Point}>>={}
 let carryShoulder:Point|undefined
 let locomotionCarry=false
 function clear(){
  for(const s of layers.values())if(s.parent)s.removeFromParent()
  delete carryArms.far
  delete carryArms.near
  carryShoulder=undefined
 }
 function legacy(kit:Equipment){
  clear()
  if(!kit.layers)return kit
  const layers={...kit.layers}
  for(const slot in layers)if(artwork(kit,slot))delete layers[slot]
  return {...kit,layers}
 }
 function paint(s:Sprite,id:number,name:string,segment?:{key:string,start:number,height:number,pivot:number[]}){
  const atlas=id<=2?icons.royal:icons['armor'+id]
  const key=(id+'_'+name) as keyof typeof cells
  let [x,y,w,h,px,py]=id<=2?cells[name==='plume'||name==='crown'?'1_helm':key]:armorCells[id][name]
  if(name==='plume'||name==='crown'){
   // The outer 11 columns only contain the tail of the approved plume.
   if(name==='plume')w=11
   else {x+=11;w-=11;px-=11}
  }
  if(segment){y+=segment.start;h=segment.height;[px,py]=segment.pivot}
  const textureKey=segment?key+'-'+segment.key+'-'+segment.height:key
  if(!textures.has(textureKey))textures.set(textureKey,new Texture({source:atlas.source,frame:new Rectangle(x,y,w,h)}))
  s.texture=textures.get(textureKey)!
  s.anchor.set(0);s.pivot.set(px,py)
 }
 function draw(kit:Equipment,motion:Movement,step:number,pose:Pose,action:boolean,block:boolean,roll?:number,backward=false,index=0,projection?:BodyProjection,armKeys?:readonly string[]){
  const head=artwork(kit,'Head'),chest=artwork(kit,'Chest'),hands=artwork(kit,'Hands'),
   legs=artwork(kit,'Legs'),feet=artwork(kit,'Feet'),main=artwork(kit,'Main hand'),secondary=artwork(kit,'Off-hand')
  if(locomotionCarry)carryShoulder=[near.x+pose.shoulder[0],near.y+pose.shoulder[1]]
  if(!(head||chest||hands||legs||feet||main||secondary))return
  const tuck=roll!==undefined
  const frame=spin.indexOf(roll??0)
  const angle=(roll??0)*Math.PI/180
  const bodyPoint=(p:Point)=>[p[0]+body.x,p[1]*body.scale.y+body.y]
  const transform=(s:Sprite,p:Point)=>{
   const a=s.rotation,x=p[0]-s.pivot.x,y=p[1]-s.pivot.y
   return [Math.round(s.x+x*Math.cos(a)-y*Math.sin(a)),Math.round(s.y+x*Math.sin(a)+y*Math.cos(a))]
  }
  const at=(p:Point,x:number,y:number)=>[Math.round(p[0]+x*Math.cos(angle)-y*Math.sin(angle)),Math.round(p[1]+x*Math.sin(angle)+y*Math.cos(angle))]
  const shoulder=pose.joints?[near.x+pose.shoulder[0]+2,near.y+pose.shoulder[1]]:action?bodyPoint(pose.shoulder):shoulders[motion][step]
  const hip=pose.joints?hips[motion as keyof typeof hips]?.[step]??[...characterSize.pelvis]:action&&pose.hip?bodyPoint(pose.hip):hips[motion as keyof typeof hips]?.[step]??[...characterSize.pelvis]
  const stance=pose.stance
  const stanceHip=projection?.pelvis?projection.projectLeg(projection.pelvis):stance?[hip[0]+stance[0],hip[1]]:hip
  const neck=action?at(shoulder,-2,-4):shoulder
  const headOffset:Record<string,number[]>={run:[5],walk:[2],jump_land:[7,4],jump_start:[4,5],jump_air:[2],jump_up:[4,1],jump_fall:[4,1]}
  const offsets=headOffset[motion]
  const headCenter=projection?.head?projection.project(projection.head):at(neck,action?0:offsets?.[step]??offsets?.[0]??0,motion==='run'?-14:-15)
  const liftWave:Record<string,number[]>={jump_start:[1,2],jump_up:[2,1],jump_air:[0],jump_fall:[-1,-2],jump_land:[-2,1]}
  const wave=Math.max(-2,Math.min(2,(track[motion]?.[step]??liftWave[motion]?.[step]??0)+(action?[0,1,2,0,-1,-2][index%6]:0)))
  const speed=motion==='run'?2:motion==='walk'||motion==='jump_fall'?1:0
  const bladeBehind=root.getChildIndex(weapon)<root.getChildIndex(body)
  // Place each piece relative to existing depth planes, leaving the source pose intact.
  function put(label:string,set:number,key:string,p:Point,rotation=0,before?:Sprite,segment?:Parameters<typeof paint>[3]){
   if(locomotionCarry)return
   if(!set||set>2&&!icons['armor'+set])return
   if(set>2&&!armorCells[set][key]){
    if(label==='cape'||label==='skirt')return
    throw Error('Missing armor cell '+set+' '+key)
   }
   let s=layers.get(label)
   if(!s){s=new Sprite();layers.set(label,s)}
   paint(s,set,key,segment)
   s.scale.set(1)
   if(backward&&speed&&(label==='cape'||label==='skirt'))s.scale.x=-1
   s.position.set(Math.round(p[0]),Math.round(p[1]));s.rotation=rotation
   root.addChildAt(s,before?root.getChildIndex(before):root.children.length)
  }
  if(!tuck)put('cape',chest,'cape'+speed+'w'+wave,neck,0,far)
  else if(chest&&(chest<=2||armorCells[chest].cape0w0)&&icons[chest<=2?'royal':'armor'+chest]){
   // Fold the rear material into the curled torso and keep it inside the ground arc.
   put('cape',chest,'cape0w0',neck,angle,far)
   const cloth=layers.get('cape')!
   cloth.scale.set(.5,.35)
   cloth.y=Math.min(cloth.y,72)
  }
  if(secondary&&off.visible){
   paint(off,secondary,secondary===1?'shield':'orb')
   if(tuck){off.y=Math.min(off.y,secondary===1?74:83)}
   else if(!block){
    off.x+=secondary===1?7:13
    off.y-=secondary===1?5:14
   }
  }
  const mainHand=near.visible?transform(near,pose.main):bodyPoint(pose.main)
  const offHand=far.visible?transform(far,pose.off):bodyPoint(pose.off)
  if(main&&weapon.visible){
   const custom=main===2
   if(!custom){
    const a=pose.impact??[pose.main[0]+16,pose.main[1]-20]
    weapon.position.set(mainHand[0],mainHand[1])
    weapon.rotation=action?Math.atan2(a[1]-pose.main[1],a[0]-pose.main[0]):0.1
   }else if(!action)weapon.rotation=-.69
   if(tuck){
    weapon.rotation=[-.7,-1.2,-.75,-.1,-.18,-1,-.86,-.65][frame]
    if(frame===1)weapon.rotation=-.55
    if(custom){weapon.rotation=-.2;weapon.y=Math.min(weapon.y,84)}
   }
   paint(weapon,main,action&&!custom?'swing':'main')
  }
  if(tuck){
   put('rearGrip',hands,'farGlove',offHand,angle,body)
   put('leggings',legs,'tuck'+frame,[0,0])
   put('boots',feet,'shoe'+frame,[0,0])
   const lift=frame===5?6:0
   put('torso',chest,'torso',[neck[0],neck[1]-lift],angle)
   put('belt',chest,'belt',[hip[0],hip[1]-lift],angle)
   put('shoulder',chest,'shoulder',[shoulder[0],shoulder[1]-lift],angle)
   put('helmet',head,'rolled'+frame,projection?.head?headCenter:tuckedHead[frame])
   put('glove',hands,'glove',mainHand,angle)
   return
  }
  const front=bladeBehind?undefined:weapon
  function limb(back:boolean,hand:Point){
   const arm=back?far:near
   const fitted=authoredArms[armKeys?.[Number(back)]??'']?.[back?'far':'near']
   const project=(p:Point)=>arm.visible?transform(arm,p):bodyPoint(p)
   const shoulderPoint=fitted?project(fitted.shoulder):pose.joints&&arm.visible?transform(arm,[pose.shoulder[0]+(back?3:-2),pose.shoulder[1]]):
    at(neck,back?3:-2,4)
   const [x,y]=shoulderPoint,dx=hand[0]-x,dy=hand[1]-y
   const joint=pose.joints?.[Number(back)]
   const elbow=fitted?project(fitted.elbow):joint&&arm.visible?transform(arm,joint):action||back&&block?[x+dx*.48-Math.sign(dy)*3,y+dy*.48+Math.sign(dx)*4]:[x+(back?4:0),y+(back?12:13)]
   const wrist=fitted?project(fitted.wrist):hand
   if(fitted)hand=project(fitted.hand)
   carryArms[back?'far':'near']={shoulder:shoulderPoint,elbow,hand}
   const u=segmentAngle(shoulderPoint,elbow),f=segmentAngle(elbow,wrist)
   const plane=back?(action&&!far.visible?near:secondary===1?off:body):front
   const k=back?'far':'near'
   put(k+'Upper',chest,back?'farUpper':'upper',shoulderPoint,u,plane)
   put(k+'Sleeve',chest,back?'farSleeve':'sleeve',elbow,f,plane)
   if(chest&&!fitted&&(action||block)){
    const upper=layers.get(k+'Upper'),sleeve=layers.get(k+'Sleeve')
    if(upper)upper.scale.x=Math.max(.65,Math.hypot(elbow[0]-x,elbow[1]-y)/14)
    if(sleeve)sleeve.scale.x=Math.max(.55,Math.hypot(hand[0]-elbow[0],hand[1]-elbow[1])/13)
   }
   // The support hand wraps around the front of the shaft once it clears the body.
   const wrapsGrip=back&&(('phase' in pose&&'back' in pose&&!pose.back)||('wrapGrip' in pose&&pose.wrapGrip))
   put(k+'Hand',hands,back?'farGlove':'glove',hand,f,pose.joints&&(!back||wrapsGrip)?undefined:plane)
  }
  limb(true,block?[off.x,off.y]:offHand)
  for(const back of [true,false]){
   const which=back?'far':'near',suffix='-'+gait(motion,step,back)
   const foot=stance?.[back?2:1]??0
   const source=projection?.legs?.find(limb=>limb?.side===which)
   const fit=limbFit(legs,which)
   if(source&&projection&&fit?.thigh&&fit.shin&&fit.split&&fit.shinRows){
    const hip=projection.projectLeg(source.hip),knee=projection.projectLeg(source.knee),ankle=projection.projectLeg(source.ankle)
    const key=which+'Leg-idle0'
    put(which+'Thigh',legs,key,hip,segmentAngle(hip,knee)-Math.PI/2,near,
      {key:'thigh',start:0,height:segmentRows(hip,knee,fit.thigh[1],fit.split,1),pivot:fit.thigh})
    put(which+'Shin',legs,key,knee,segmentAngle(knee,ankle)-Math.PI/2,near,
      {key:'shin',start:fit.split-2,height:segmentRows(knee,ankle,fit.shin[1],fit.shinRows,1),pivot:fit.shin})
   }else put(which+'Leg',legs,which+'Leg'+suffix,[Math.round(foot*.65+(stance?.[0]??0)*.35),0],0,near)
   let bootOffset=[foot,0]
   const boot=limbFit(feet,which)
   if(source?.foot&&projection&&boot?.boot&&boot.contour){
    const ankle=projection.projectLeg(source.foot)
    const angle=source.foot[2]
    const sole=projection.projectLeg([source.foot[0],source.sole])[1]
    const place=bootFitting([...ankle,angle],Math.min(95,sole),boot.contour)
    const key=which+'Boot-idle0'
    const cell=feet<=2?cells[(feet+'_'+key) as keyof typeof cells]:armorCells[feet][key]
    put(which+'Boot',feet,key,[place.x,place.y],angle,near,{key:'foot',start:0,height:cell[3],pivot:boot.boot})
    continue
   }
   if(source&&projection&&feet){
    const key=which+'Boot'+suffix
    const cell=feet<=2?cells[(feet+'_'+key) as keyof typeof cells]:armorCells[feet]?.[key]
    if(cell){
     const [,,w,h,px,py]=cell
     const [x,sole]=projection.projectLeg([source.ankle[0],source.sole])
     bootOffset=[x-Math.round(w*.42)+px,Math.min(95,sole)-h+py]
    }
   }
   put(which+'Boot',feet,which+'Boot'+suffix,bootOffset,0,near)
  }
  put('torso',chest,'torso',neck,pose.joints?Math.atan2(neck[0]-stanceHip[0],stanceHip[1]-neck[1]):0,near)
  if(chest===2||chest>2)put('skirt',chest,'robe'+speed+'w'+wave,stanceHip,0,near)
  put('belt',chest,'belt',stanceHip,0,near)
  if(stance){
   const torso=layers.get('torso')
   if(torso)torso.scale.x=stance[3]
   const cape=layers.get('cape')
   if(cape&&root.children.includes(cape)&&Math.cos(stance[4]*Math.PI/180)<0){
    root.setChildIndex(cape,root.getChildIndex(near))
   }
  }
  if(head===1&&(speed||wave)){
   put('helmet',1,'crown',headCenter,0,near)
   put('plume',1,'plume',[headCenter[0],headCenter[1]+Math.round(wave/2)-speed],0,near)
  }else put('helmet',head,'helm',headCenter,0,near)
  limb(false,mainHand)
  put('pauldron',chest,'shoulder',at(neck,-3,5),0,front)
  if('wrapGrip' in pose&&pose.wrapGrip){
   // Impale only. The boots and torso have now been inserted before the
   // bare near arm. Bring the blade forward, then dress the gripping arm.
   root.addChild(weapon,near)
   for(const key of ['farHand','nearUpper','nearSleeve','pauldron','nearHand']){
    const layer=layers.get(key)
    if(layer?.parent===root)root.addChild(layer)
   }
  }
 }
 function drawLocomotion(kit:Equipment,gait:ArmorGait,index:number,pose:ArmorPose,
  planes:{farLeg:Sprite,farFoot:Sprite,core:Sprite,nearLeg:Sprite,nearArm:Sprite},holding:boolean,backward:boolean,dx:number,dy:number){
  const arms={...carryArms}
  clear()
  const head=artwork(kit,'Head'),chest=artwork(kit,'Chest'),hands=artwork(kit,'Hands')
  const legs=artwork(kit,'Legs'),feet=artwork(kit,'Feet')
  const speed=gait==='run'?2:1
  const wave=armorWave(gait,index)
  function put(label:string,id:number,name:string,at:Point,angle:number,before?:Sprite,segment?:Parameters<typeof paint>[3]){
   const atlas=id<=2?icons.royal:icons['armor'+id]
   if(!id||!atlas||!(id<=2?Object.hasOwn(cells,id+'_'+name):armorCells[id]?.[name]))return
   let sprite=layers.get(label)
   if(!sprite){sprite=new Sprite();layers.set(label,sprite)}
   paint(sprite,id,name,segment)
   sprite.position.set(Math.round(at[0]),Math.round(at[1]))
   sprite.rotation=angle
   sprite.scale.set(backward&&label==='cape'?-1:1,1)
   if(before)root.addChildAt(sprite,root.getChildIndex(before))
   else root.addChild(sprite)
  }
  put('cape',chest,'cape'+speed+'w'+wave,pose.shoulder,pose.lean*.35,far)
  for(const side of ['far','near'] as const){
   const p=pose[side]
   const leg=limbFit(legs,side),boot=limbFit(feet,side)
   const before=side==='far'?planes.core:planes.nearArm
   if(leg?.thigh&&leg.shin&&leg.split&&leg.shinRows){
    const key=side+'Leg-idle0'
    put(side+'Thigh',legs,key,pose.hip,segmentAngle(pose.hip,p.knee)-Math.PI/2,before,
      {key:'thigh',start:0,height:segmentRows(pose.hip,p.knee,leg.thigh[1],leg.split,1),pivot:leg.thigh})
    // The lowest rows of the old one-piece greave sat behind the idle boot.
    // Leave that overlap to the separately attached foot on the new rig.
    put(side+'Shin',legs,key,p.knee,segmentAngle(p.knee,p.foot)-Math.PI/2,before,
      {key:'shin',start:leg.split-2,height:segmentRows(p.knee,p.foot,leg.shin[1],leg.shinRows,1),pivot:leg.shin})
   }
   if(boot?.boot&&boot.contour){
    const place=bootFitting(p.foot,p.sole,boot.contour)
    const cell=feet<=2?cells[(feet+'_'+side+'Boot-idle0') as keyof typeof cells]:armorCells[feet][side+'Boot-idle0']
    put(side+'Boot',feet,side+'Boot-idle0',[place.x,place.y],place.angle,side==='far'?planes.nearLeg:before,
      {key:'foot',start:0,height:cell[3],pivot:boot.boot})
   }
  }
  put('torso',chest,'torso',pose.shoulder,pose.lean,planes.nearArm)
  put('skirt',chest,'robe'+speed+'w'+wave,pose.hip,pose.lean*.35,planes.nearArm)
  put('belt',chest,'belt',pose.hip,0,planes.nearArm)
  put('helmet',head,'helm',pose.head,pose.head[2],planes.nearArm)
  for(const side of ['far','near'] as const){
   const p=pose[side], arm=holding&&arms[side]
   const shift=(point:Point)=>[point[0]+dx,point[1]+dy]
   const {shoulder,elbow,hand}=arm?{shoulder:shift(arm.shoulder),elbow:shift(arm.elbow),hand:shift(arm.hand)}:
    {shoulder:pose.shoulder,elbow:p.elbow,hand:p.hand}
   const isFar=side==='far'
   const before=isFar?planes.farLeg:root.getChildIndex(weapon)>root.getChildIndex(near)?weapon:undefined
   const upper=segmentAngle(shoulder,elbow), lower=segmentAngle(elbow,hand)
   put(side+'Upper',chest,isFar?'farUpper':'upper',shoulder,upper,before)
   put(side+'Sleeve',chest,isFar?'farSleeve':'sleeve',elbow,lower,before)
   put(side+'Hand',hands,isFar?'farGlove':'glove',hand,lower,before)
   if(!isFar)put('pauldron',chest,'shoulder',shoulder,holding?0:pose.lean,before)
  }
 }
 return {legacy,draw,drawLocomotion,get carryShoulder(){return carryShoulder},get preparingCarry(){return locomotionCarry},
  setLocomotionCarry(value:boolean){locomotionCarry=value},
  dispose(){clear();layers.forEach(s=>s.destroy());textures.forEach(t=>t.destroy(false))}}
}
