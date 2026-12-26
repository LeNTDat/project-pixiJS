import {characterSize} from './characterSize'
import {armorCells,artwork,owners} from './armor'
import {Container,Rectangle,Sprite,Texture} from 'pixi.js'
import cells from '../assets/sets/royal.json'
import shoulders from '../assets/characters/combat/shoulders.json'
import hips from '../assets/characters/combat/hips.json'
import type {Equipment,Pose} from './combat'

type Movement=keyof typeof shoulders
type Point=number[]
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
 function clear(){
  for(const s of layers.values())if(s.parent)s.removeFromParent()
 }
 function legacy(kit:Equipment){
  clear()
  if(!kit.layers)return kit
  const layers={...kit.layers}
  for(const slot in layers)if(artwork(kit,slot))delete layers[slot]
  const head=artwork(kit,'Head')
  if(owners.every(slot=>artwork(kit,slot))&&![21,24,13].includes(head))
   layers.Lining=kit.layers.Chest
  return {...kit,layers}
 }
 function paint(s:Sprite,id:number,name:string){
  const atlas=id<=2?icons.royal:icons['armor'+id]
  const key=(id+'_'+name) as keyof typeof cells
  let [x,y,w,h,px,py]=id<=2?cells[name==='plume'||name==='crown'?'1_helm':key]:armorCells[id][name]
  if(name==='plume'||name==='crown'){
   // The outer 11 columns only contain the tail of the approved plume.
   if(name==='plume')w=11
   else {x+=11;w-=11;px-=11}
  }
  if(!textures.has(key))textures.set(key,new Texture({source:atlas.source,frame:new Rectangle(x,y,w,h)}))
  s.texture=textures.get(key)!
  s.anchor.set(0);s.pivot.set(px,py)
 }
 function draw(kit:Equipment,motion:Movement,step:number,pose:Pose,action:boolean,block:boolean,roll?:number,backward=false,index=0){
  const head=artwork(kit,'Head'),chest=artwork(kit,'Chest'),hands=artwork(kit,'Hands'),
   legs=artwork(kit,'Legs'),feet=artwork(kit,'Feet'),main=artwork(kit,'Main hand'),secondary=artwork(kit,'Off-hand')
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
  const stanceHip=stance?[hip[0]+stance[0],hip[1]]:hip
  const neck=action?at(shoulder,-2,-4):shoulder
  const headOffset:Record<string,number[]>={run:[5],walk:[2],jump_land:[7,4],jump_start:[4,5],jump_air:[2],jump_up:[4,1],jump_fall:[4,1]}
  const offsets=headOffset[motion]
  const headCenter=at(neck,action?0:offsets?.[step]??offsets?.[0]??0,motion==='run'?-14:-15)
  const liftWave:Record<string,number[]>={jump_start:[1,2],jump_up:[2,1],jump_air:[0],jump_fall:[-1,-2],jump_land:[-2,1]}
  const wave=Math.max(-2,Math.min(2,(track[motion]?.[step]??liftWave[motion]?.[step]??0)+(action?[0,1,2,0,-1,-2][index%6]:0)))
  const speed=motion==='run'?2:motion==='walk'||motion==='jump_fall'?1:0
  const bladeBehind=root.getChildIndex(weapon)<root.getChildIndex(body)
  // Place each piece relative to existing depth planes, leaving the source pose intact.
  function put(label:string,set:number,key:string,p:Point,rotation=0,before?:Sprite){
   if(!set||set>2&&!icons['armor'+set])return
   if(set>2&&!armorCells[set][key]){
    if(label==='cape'||label==='skirt')return
    throw Error('Missing armor cell '+set+' '+key)
   }
   let s=layers.get(label)
   if(!s){s=new Sprite();layers.set(label,s)}
   paint(s,set,key)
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
   put('helmet',head,'rolled'+frame,tuckedHead[frame])
   put('glove',hands,'glove',mainHand,angle)
   return
  }
  const front=bladeBehind?undefined:weapon
  function limb(back:boolean,hand:Point){
   const shoulderPoint=at(neck,back?3:-2,4)
   const [x,y]=shoulderPoint,dx=hand[0]-x,dy=hand[1]-y
   const joint=pose.joints?.[Number(back)]
   const elbow=joint?[joint[0]+near.x,joint[1]+near.y]:action||back&&block?[x+dx*.48-Math.sign(dy)*3,y+dy*.48+Math.sign(dx)*4]:[x+(back?4:0),y+(back?12:13)]
   const u=Math.atan2(elbow[1]-y,elbow[0]-x),f=Math.atan2(hand[1]-elbow[1],hand[0]-elbow[0])
   const plane=back?(action?near:secondary===1?off:body):front
   const k=back?'far':'near'
   put(k+'Upper',chest,back?'farUpper':'upper',shoulderPoint,u,plane)
   put(k+'Sleeve',chest,back?'farSleeve':'sleeve',elbow,f,plane)
   if(chest&&(action||block)){
    const upper=layers.get(k+'Upper'),sleeve=layers.get(k+'Sleeve')
    if(upper)upper.scale.x=Math.max(.65,Math.hypot(elbow[0]-x,elbow[1]-y)/14)
    if(sleeve)sleeve.scale.x=Math.max(.55,Math.hypot(hand[0]-elbow[0],hand[1]-elbow[1])/13)
   }
   put(k+'Hand',hands,back?'farGlove':'glove',hand,f,pose.joints&&!back?undefined:plane)
  }
  limb(true,block?[off.x,off.y]:offHand)
  for(const back of [true,false]){
   const which=back?'far':'near',suffix='-'+gait(motion,step,back)
   const foot=stance?.[back?2:1]??0
   put(which+'Leg',legs,which+'Leg'+suffix,[Math.round(foot*.65+(stance?.[0]??0)*.35),0],0,near)
   put(which+'Boot',feet,which+'Boot'+suffix,[foot,0],0,near)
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
 }
 return {legacy,draw,dispose(){clear();layers.forEach(s=>s.destroy());textures.forEach(t=>t.destroy(false))}}
}
