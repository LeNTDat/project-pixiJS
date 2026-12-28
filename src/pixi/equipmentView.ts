import guardPoses from '../assets/guard/poses.json'
import standard from '../assets/standard/rig.json'
import manual from '../assets/manual-combo/rig.json'
import {ballisticAim,launcher} from './ballisticAim'
import {fittings} from './standard'
import knives from '../assets/knives/rig.json'
import sword from '../assets/greatsword/rig.json'
import {characterSize} from './characterSize'
import {royalView} from './royalView'
import {armorPose,type ArmorGait} from './armorLocomotion'
import {carryFrame,carryTranslation} from './locomotionCarry'
import {canSplitAction} from './locomotionTransition'
import {coverageOf,coverageTextures,type BodyProjection} from './armorCoverage'
import {bodyRow,projectBody} from './bodyProjection'
import {artwork} from './armor'
import {wardrobe} from './wearables'
import { family } from './arsenal'
import { attachment } from './attachment'
import { rigAngle, rotate } from './aim'
import atlas from '../assets/characters/aim.json'
import hips from '../assets/characters/combat/hips.json'
import actions from '../assets/characters/combat/actions.json'
import { Container, Sprite, Texture, Rectangle } from 'pixi.js'
import shoulders from '../assets/characters/combat/shoulders.json'
import { carry, clips, freeHand, type Equipment, type Guard, type Pose } from './combat'

type Movement = keyof typeof shoulders
type Action = keyof typeof clips
type ManualPose=(typeof manual.clips)[keyof typeof manual.clips]['frames'][number]
const groundedMotion=(motion:Movement)=>motion==='idle'||motion==='walk'||motion==='run'||motion==='jump_land'||motion.startsWith('turn_')


export function createEquipmentView(textures: Record<string, Texture>,icons:Record<string,Texture>={}) {
  const clothes=wardrobe(icons)
  const parts = new Map<number,Texture>()
  function part(action: Action, index: number, column: number) {
    const row = atlas[action as keyof typeof atlas]+index
    const id = row*4+column
    if (!parts.has(id)) parts.set(id,new Texture({source:textures.aim.source,
      frame:new Rectangle(id%8*100,Math.floor(id/8)*100,100,100)}))
    return parts.get(id)!
  }
  // Keep the authored wind-up and recovery relative to the release orientation.
  function rotation(action: Action,index: number,target: number[],dx: number,dy: number) {
    const kind=launcher(action)
    if(kind)return ballisticAim(kind,target,dx,dy).angle
    const poses: Pose[] = clips[action].frames
    const pose = poses[index]
    const release = poses.find(p=>p.event==='spell_release'||p.event==='projectile_release') ?? pose
    const tip = release.spell ?? release.projectile!
    const barrel = release.spell ? Math.atan2(tip[1]-release.main[1],tip[0]-release.main[0])
      : 0
    const aim = target.map((v,i)=>v-(i ? dy : dx)+release.shoulder[i]-pose.shoulder[i])
    return rigAngle(aim,release.shoulder,tip,barrel)
  }
  function pivot(sprite: Sprite, joint: number[], angle: number) {
    sprite.pivot.set(joint[0],joint[1])
    sprite.x += joint[0]
    sprite.y += joint[1]
    sprite.rotation = angle
  }
  function resetArms() {
    fittingsView.reset()
    axeLight.visible=false
    air.visible=glove.visible=false
    body.scale.set(1)
    for (const sprite of [near,far,weapon,off,glove]) {
      sprite.rotation = 0
      sprite.scale.set(1)
      sprite.pivot.set(0)
    }
  }
  const root = new Container()
  root.pivot.set(...characterSize.ground)
  const trail = new Sprite()
  const far = new Sprite()
  const legs = new Sprite()
  const body = new Sprite()
  const off = new Sprite()
  const near = new Sprite()
  const weapon = new Sprite()
  const axeLight=new Sprite()
  axeLight.visible=false
  const axeLights=new Map<string,Texture>()
  const belowGround=new Map<string,Texture>()
  const air=new Sprite()
  air.pivot.set(0,8)
  const glove=new Sprite()
  function attach(equip:Equipment,pose:Pose,dx:number,dy:number,angle=0) {
    const id=equip.main
    glove.visible=id==='cestus'
    if(glove.visible) {
      show(glove,id,0,pose.off[0]+dx,pose.off[1]+dy)
      glove.pivot.set(32,50)
    }
    if(id==='fist'){weapon.visible=false;return}
    const a=attachment(id,pose)
    if(!a.anchor)return
    const grip=rotate(pose.main,pose.shoulder,angle)
    show(weapon,id,0,grip[0]+dx,grip[1]+dy)
    weapon.pivot.set(a.anchor[0],a.anchor[1])
    weapon.rotation=a.angle+angle
  }
  off.anchor.set(0.5)
  // Only the weapon can cross the body plane. The off hand stays behind it.
  root.addChild(trail, off, far, glove, legs, body, near, weapon,axeLight,air)
  const fittingsView=fittings(textures,root,weapon,off,glove)
  const royal=royalView(root,icons,body,near,far,weapon,off)
  const covered=coverageTextures()
  const sourceKeys=new WeakMap<Sprite,string>()
  const ready=(kit:Equipment,slot:string)=>{
    const id=artwork(kit,slot)
    return !!id&&!!icons[id<=2?'royal':'armor'+id]
  }
  function cover(kit:Equipment,sprite:Sprite){
    const region=coverageOf(sourceKeys.get(sprite)??'')
    sprite.texture=covered.omit(sprite.texture,region,ready(kit,'Head'),ready(kit,'Feet'))
    return region
  }
  function fitBody(kit:Equipment,warp?:(point:number[])=>number[]):BodyProjection{
    const region=cover(kit,body)
    const lower=legs.visible?cover(kit,legs):region
    const project=(point:number[])=>{
      const [x,y]=warp?warp(point):point
      return [x+body.x,y*body.scale.y+body.y]
    }
    const projectLeg=legs.visible?(point:number[])=>[point[0]+legs.x,point[1]+legs.y]:project
    return {head:region?.center,pelvis:lower?.pelvis,legs:lower?.steps,project,projectLeg}
  }
  const farLeg=new Sprite(),farFoot=new Sprite(),nearLeg=new Sprite()
  const locomotionParts=[farLeg,farFoot,nearLeg]
  type GaitSample={gait:ArmorGait,index:number,parts:readonly Texture[]}
  function clearLocomotion(){
    for(const sprite of locomotionParts)sprite.removeFromParent()
  }
  function actionLower(kit:Equipment,sample:GaitSample,projection:BodyProjection):BodyProjection{
    const {gait,index,parts}=sample
    const pose=armorPose(gait,index)
    const boots=ready(kit,'Feet')
    legs.visible=false
    farLeg.texture=parts[1]
    farFoot.texture=parts[3]
    farFoot.visible=!boots
    nearLeg.texture=covered.omit(parts[4],coverageOf(gait+'/'+index),true,boots)
    for(const sprite of locomotionParts)root.addChildAt(sprite,root.getChildIndex(body))
    return {...projection,pelvis:pose.hip,projectLeg:point=>point,
      legs:(['far','near'] as const).map(side=>{
        const limb=pose[side]
        return {side,hip:pose.hip,knee:limb.knee,ankle:limb.foot,foot:limb.foot,sole:limb.sole}
      })}
  }
  function drawLocomotion(kit:Equipment,gait:ArmorGait,index:number,parts:readonly Texture[],holding:boolean,backward:boolean){
    clearLocomotion()
    const pose=armorPose(gait,index)
    const shoulder=royal.carryShoulder
    const [dx,dy]=holding&&shoulder?carryTranslation(kit.main,shoulder,pose.shoulder):[0,0]
    if(holding){
      for(const sprite of [far,near,weapon,off,glove,trail,axeLight,air]){
        if(sprite.visible)sprite.position.set(sprite.x+dx,sprite.y+dy)
      }
      fittingsView.moveCarry(kit,dx,dy,pose.lean)
    }
    if(!holding){
      royal.legacy(kit)
      resetArms()
      weapon.visible=off.visible=trail.visible=false
      far.texture=parts[0]
      near.texture=parts[5]
      far.position.set(0);near.position.set(0)
      far.visible=near.visible=true
    }
    legs.visible=false
    body.texture=parts[2]
    body.position.set(0);body.scale.set(1);body.visible=true
    for(const [sprite,row] of [[farLeg,1],[farFoot,3],[nearLeg,4]] as const)sprite.texture=parts[row]
    const boots=ready(kit,'Feet')
    farFoot.visible=!boots
    nearLeg.texture=covered.omit(nearLeg.texture,coverageOf(gait+'/'+index),ready(kit,'Head'),boots)
    root.addChildAt(farLeg,root.getChildIndex(body))
    root.addChildAt(farFoot,root.getChildIndex(body)+1)
    root.addChildAt(nearLeg,root.getChildIndex(farFoot)+1)
    royal.drawLocomotion(kit,gait,index,pose,{farLeg,farFoot,core:body,nearLeg,nearArm:near},holding,backward,dx,dy)
  }
  function show(sprite: Sprite, name: string, index: number, x = 0, y = 0) {
    if(import.meta.env.DEV&&!textures[name+'/'+index])throw Error('Missing '+name+'/'+index)
    sprite.texture = textures[name + '/' + index]
    sourceKeys.set(sprite,name+'/'+index)
    sprite.position.set(x, y)
  }
  // The same pelvis offset applies to both hand attachments and event origins.
  function offset(action: Action, index: number, motion: Movement, step: number, collision=false) {
    if(action?.startsWith('mc_')||action?.startsWith('knife_')||action==='gs_slash'||action==='gs_thrust'){
      const [x,y]=shoulders[motion][step]
      const p=manual.clips[action as keyof typeof manual.clips]?.frames[index] as ManualPose|undefined
      if(p&&'dip' in p){
        const planted=groundedMotion(motion)&&(collision&&'hitPlanted' in p?p.hitPlanted:p.planted)
        return [x-50,planted?0:y-35+(collision&&'hitDip' in p?p.hitDip??p.dip:p.dip)]
      }
      return [x-50,y-35]
    }
    if (motion === 'idle' || motion === 'turn_left' || motion === 'turn_right' ||
        action === 'staff_carry' || action === 'staff_rest') return [0, 0]
    const [x, y] = hips[motion][step]
    const pose:Pose=clips[action].frames[index]
    const [u,v] = pose.hip ?? hips[action as keyof typeof hips][index]
    return [x - u, y - v]
  }

  function cell(name:string,index:number,size:number,width=size,height=size){
    const id=({guardArms:12000,manualArms:7000,manualEffects:9000,knives:5000,trails:6000,gsBlades:1000,gsArms:2000,gsEffects:3000} as Record<string,number>)[name]+index
    if(!parts.has(id)){
      const sheet=textures[name],columns=sheet.width/size
      parts.set(id,new Texture({source:sheet.source,frame:new Rectangle(index%columns*size,Math.floor(index/columns)*height,width,height)}))
    }
    return parts.get(id)!
  }
  function blade(kit:Equipment){
    const row=Object.keys(sword.colors).indexOf(kit.sword??'Iron')
    weapon.texture=cell('gsBlades',Math.max(0,row),96,96,32)
    weapon.visible=true
  }
  // Sample intact scanlines from the dressed core, tapering displacement to
  // zero at the moving pelvis. No hard cut between chest and planted legs.
  const bends=new Map<string,Texture>()
  function bend(lean:number,shoulder:number,dip=0,stance?:number[]){
    if(!lean&&!dip&&!stance)return
    const src=body.texture,key=[src.uid,lean,shoulder,dip,...stance??[]].join('/')
    if(!bends.has(key)){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=100
      const ctx=canvas.getContext('2d')!,image=src.source.resource as CanvasImageSource
      for(let y=0;y<100;y++){
        const row=bodyRow(y,shoulder,lean,dip,stance)
        const {t,x,landing,width,split,rear,front}=row
        if(split){
          ctx.drawImage(image,src.frame.x,src.frame.y+y,split,1,rear,landing,split,1)
          ctx.drawImage(image,src.frame.x+split,src.frame.y+y,100-split,1,split+front,landing,100-split,1)
        }else{
          if(!stance&&t>0&&t<1)ctx.drawImage(image,src.frame.x,src.frame.y+y,100,1,Math.round(x-2*Math.sin(Math.PI*t)),landing,width,1)
          ctx.drawImage(image,src.frame.x,src.frame.y+y,100,1,Math.round(x),landing,width,1)
        }
      }
      const result=Texture.from(canvas)
      result.source.scaleMode='nearest'
      bends.set(key,result)
    }
    body.texture=bends.get(key)!
  }
  function knife(kit:Equipment,clip:keyof typeof knives.clips|null,index:number,motion:Movement,step:number){
    const pose=clip?knives.clips[clip].frames[index]:knives.carry
    const [x,y]=shoulders[motion][step],dx=x-50,dy=y-35
    const under=royal.legacy(kit)
    legs.visible=false
    body.scale.set(1)
    show(body,'core_'+motion,step)
    const projection=royal.preparingCarry?undefined:fitBody(kit,point=>projectBody(point,y,pose.lean,0))
    if(!royal.preparingCarry){
      clothes.dress(body,'body',under)
      bend(pose.lean,y)
    }
    near.visible=far.visible=true
    near.texture=cell('knives',pose.slot*2+1,100)
    far.texture=cell('knives',pose.slot*2,100)
    near.position.set(dx,dy);far.position.set(dx,dy)
    weapon.visible=true
    show(weapon,'dagger',0,pose.main[0]+dx,pose.main[1]+dy)
    weapon.pivot.set(32,50);weapon.angle=pose.angle
    root.setChildIndex(weapon,root.children.length-1)
    if(kit.main==='dual_dagger'){
      glove.visible=true
      show(glove,'dagger',0,pose.off[0]+dx,pose.off[1]+dy)
      glove.pivot.set(32,50);glove.angle=pose.farAngle
      off.visible=false
    }else{
      off.visible=kit.off!=='none'
      if(off.visible)show(off,kit.off,0,pose.off[0]+dx,pose.off[1]+dy-(kit.off==='orb'?9:0))
    }
    trail.visible=!!clip&&index>=2&&index<5
    if(trail.visible){trail.texture=cell('trails',pose.slot,100);trail.position.set(dx,dy)}
    clothes.dress(weapon,'weapon',under);clothes.dress(off,'off',under)
    fittingsView.apply(kit,pose,dx,dy)
    royal.draw(kit,motion,step,pose,!!clip,false,undefined,false,index,projection)
  }
  function great(kit:Equipment,action:'gs_slash'|'gs_thrust'|null,index:number,motion:Movement,step:number,backward:boolean){
    const pose=action?sword.clips[action].frames[index]:sword.carry
    const [x,y]=shoulders[motion][step],dx=x-50,dy=y-35
    body.scale.set(1)
    show(body,'core_'+motion,step)
    const under=royal.legacy(kit)
    legs.visible=false
    const projection=royal.preparingCarry?undefined:fitBody(kit,point=>projectBody(point,y,pose.lean,0))
    if(!royal.preparingCarry){
      clothes.dress(body,'body',under)
      bend(pose.lean,y)
    }
    off.visible=glove.visible=false
    near.visible=far.visible=true
    near.texture=cell('gsArms',pose.slot*2+1,100)
    far.texture=cell('gsArms',pose.slot*2,100)
    near.position.set(dx,dy);far.position.set(dx,dy)
    blade(kit)
    weapon.pivot.set(...sword.grip)
    weapon.position.set(pose.main[0]+dx,pose.main[1]+dy)
    const inertia=motion==='run'?3:motion==='walk'?2:0
    weapon.angle=pose.angle+(action?0:inertia*Math.sin(step*Math.PI/4)*(backward?-1:1))
    const behind=pose.angle<-82
    root.setChildIndex(weapon,behind?1:root.children.length-1)
    trail.visible=!!action&&(action==='gs_slash'?index>=6&&index<12:index<5)
    if(trail.visible){
      trail.texture=cell('gsEffects',pose.slot,200)
      trail.position.set(dx-25,dy-60)
    }
    royal.draw(kit,motion,step,pose,true,false,undefined,backward,index,projection)
  }
  function highlightAxe(alpha:number,finisher:boolean){
    const original=weapon.texture
    const key=original.uid+':'+finisher
    if(!axeLights.has(key)){
      const {x,y,width,height}=original.frame
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      const ctx=canvas.getContext('2d')!
      ctx.drawImage(original.source.resource as CanvasImageSource,x,y,width,height,0,0,width,height)
      const pixels=ctx.getImageData(0,0,width,height)
      for(let row=0;row<height;row++)for(let col=0;col<width;col++){
        const at=(row*width+col)*4
        // The cutting lobes sit outside the axial band of the haft and socket.
        if(col<49||Math.abs(row-24)<=7){
          pixels.data[at+3]=0
          continue
        }
        const value=Math.max(pixels.data[at],pixels.data[at+1],pixels.data[at+2])
        if(value<65){pixels.data[at+3]=0;continue}
        pixels.data[at]=finisher?255:Math.round(value*.72)
        pixels.data[at+1]=finisher?Math.round(65+value*.36):255
        pixels.data[at+2]=finisher?Math.round(value*.24):255
      }
      ctx.putImageData(pixels,0,0)
      const texture=Texture.from(canvas)
      texture.source.scaleMode='nearest'
      axeLights.set(key,texture)
    }
    axeLight.texture=axeLights.get(key)!
    axeLight.position.copyFrom(weapon.position)
    axeLight.pivot.copyFrom(weapon.pivot)
    axeLight.scale.copyFrom(weapon.scale)
    axeLight.rotation=weapon.rotation
    axeLight.alpha=alpha
    axeLight.visible=true
    const weaponIndex=root.getChildIndex(weapon)
    const lightIndex=root.getChildIndex(axeLight)
    root.setChildIndex(axeLight,lightIndex<weaponIndex?weaponIndex:weaponIndex+1)
  }
  function manualPose(kit:Equipment,action:keyof typeof manual.clips,index:number,motion:Movement,step:number,brace?:typeof guardPoses.polearm[number]&{mount?:number[]}){
    const p=brace?{...brace,ground:false,ms:0,weaponMount:brace.mount??brace.main,materialY:[] as number[]}:manual.clips[action].frames[index]
    const [dx,baseY]=brace?[shoulders[motion][step][0]-50,brace.planted?0:shoulders[motion][step][1]-35]:offset(action,index,motion,step)
    const material=standard.names.indexOf(kit.standard?.main??'Iron')
    const dy=baseY+('materialY' in p?p.materialY?.[Math.max(0,material)]??0:0)
    const under=royal.legacy(kit)
    legs.visible=false
    body.scale.set(1)
    show(body,'core_'+motion,step)
    const heavy='depth' in p
    const shoulder=shoulders[motion][step][1],dip=heavy?p.dip:0,stance='stance' in p?p.stance:undefined
    const projection=royal.preparingCarry?undefined:fitBody(kit,point=>projectBody(point,shoulder,p.lean,dip,stance))
    if(!royal.preparingCarry){
      clothes.dress(body,'body',under)
      bend(p.lean,shoulder,dip,stance)
    }
    near.visible=far.visible=true
    near.texture=cell(brace?'guardArms':'manualArms',p.slot*2+1,100)
    far.texture=cell(brace?'guardArms':'manualArms',p.slot*2,100)
    near.position.set(dx,dy);far.position.set(dx,dy)
    const id=kit.main
    weapon.visible=id!=='fist'
    if(id==='melee_2h'){
      blade(kit);weapon.pivot.set(...sword.grip)
    }else if(id==='melee_1h'){
      show(weapon,'slash_gear',0)
      const [x,y]=clips.slash.frames[0].main;weapon.pivot.set(x,y)
    }else if(weapon.visible){
      show(weapon,id==='dual_dagger'?'dagger':id,0)
      weapon.pivot.set(32,50)
    }
    const mount='weaponMount' in p?p.weaponMount??p.main:p.main
    weapon.position.set(mount[0]+dx,mount[1]+dy)
    weapon.angle=p.angle
    if(heavy&&id==='melee_2h')weapon.scale.x=p.depth
    if(id==='melee_2h'&&'embedded' in p&&p.embedded&&p.angle===90){
      // A vertical sword's texture x axis is vertical in the world. Clip the
      // texels below the ground plane, keeping its original pivot and scale.
      const {source,frame}=weapon.texture
      const width=Math.min(frame.width,Math.floor(weapon.pivot.x+characterSize.ground[1]-weapon.y))
      if(width>0&&width<frame.width){
        const key=[weapon.texture.uid,width].join('/')
        if(!belowGround.has(key))belowGround.set(key,new Texture({
          source,frame:new Rectangle(frame.x,frame.y,width,frame.height),
        }))
        weapon.texture=belowGround.get(key)!
      }
    }
    root.setChildIndex(weapon,heavy?p.back?root.getChildIndex(far):root.children.length-1:p.angle<-82&&id==='melee_2h'?1:root.children.length-1)
    if((brace&&!brace.back&&id!=='polearm')||('wrapGrip' in p&&p.wrapGrip))root.setChildIndex(weapon,root.getChildIndex(near))
    glove.visible=id==='dual_dagger'||id==='cestus'
    if(glove.visible){
      show(glove,id==='dual_dagger'?'dagger':id,0,p.off[0]+dx,p.off[1]+dy)
      glove.pivot.set(32,50);glove.angle=p.farAngle
    }
    off.visible=freeHand(id)&&kit.off!=='none'
    if(off.visible)show(off,kit.off,0,p.off[0]+dx,p.off[1]+dy-(kit.off==='orb'?9:0))
    clothes.dress(weapon,'weapon',under);clothes.dress(off,'off',under)
    fittingsView.apply(kit,p,dx,dy)
    if(id==='great_axe'&&'planted' in p&&index>0&&(action==='mc_ga_reverse'||action==='mc_ga_chop')){
      const alpha=p.groundFx ? (p.ground ? .27 : .12) : (p.planted ? 0 : .38)
      if(alpha)highlightAxe(alpha,action==='mc_ga_chop')
    }
    if(id==='cestus'&&(index===3||index===4)){
      const hand=p.side==='far'?p.off:p.main
      const a=attachment(id,{...p,main:hand,impact:[hand[0]+1,hand[1]]})
      air.texture=textures.air;air.visible=true
      air.position.set(hand[0]+dx,hand[1]+dy);air.rotation=a.angle
      air.width=Math.hypot(a.tip[0]-hand[0],a.tip[1]-hand[1])
    }
    trail.visible=heavy?p.fx:index===3||index===4
    if(trail.visible){
      trail.texture=cell('manualEffects',p.slot,200)
      trail.position.set(dx-50,heavy&&p.groundFx?-60:dy-60)
    }
    royal.draw(kit,motion,step,p,true,false,undefined,false,index,projection)
  }
  function drawRoll(equip: Equipment, frame: number) {
    clearLocomotion()
    royal.setLocomotionCarry(false)
    const original=equip
    equip=royal.legacy(original)
    off.anchor.set(.5)
    resetArms()
    const pose = actions.roll.frames[frame]
    far.visible = near.visible = trail.visible = legs.visible = false
    body.scale.set(1)
    show(body, 'roll', frame)
    const projection=fitBody(original)
    clothes.dress(body,'roll',equip)
    weapon.visible = equip.enabled
    off.visible = freeHand(equip.main) && equip.off !== 'none'
    if (!equip.enabled && !off.visible){royal.draw(original,'idle',0,pose,true,false,pose.rotation,false,frame,projection);return}
    if(equip.main==='melee_2h'){
      glove.visible=false
      blade(original)
      const [,,x,y,angle]=hips.stow_heavy[frame]
      weapon.pivot.set(44,16)
      weapon.angle=angle+180
      weapon.position.set(x,Math.min(y,87-Math.ceil(44*Math.abs(Math.sin(weapon.rotation)))))
      root.setChildIndex(weapon,1)
      royal.draw(original,'idle',0,pose,true,false,pose.rotation,false,frame,projection)
      return
    }
    const clip = carry[family(equip.main)]
    if (clip === 'slash' || clip === 'wand_cast') {
      const [px, py] = clips[clip].frames[0].main
      weapon.pivot.set(px, py)
      // Lead the tucked wrist on the plant to keep the blade clear of the ground.
      weapon.angle = [22, 25, 40, 160, 215, 267, 348, 360][frame]
      show(weapon, clip + '_gear', 0, pose.main[0], pose.main[1])
      root.setChildIndex(weapon, root.children.length - 1)
    } else {
      // Both hands tuck together. Carry the bare weapon along the spine.
      const name = (`stow_${clip}`) as const
      const [px, py, x, y, angle] = hips[name][frame]
      weapon.pivot.set(px, py)
      weapon.angle = angle
      show(weapon, name, 0, x, y)
      root.setChildIndex(weapon, 1)
    }
    const local=attachment(equip.main,clips[clip].frames[0])
    if(local.anchor) {
      show(weapon,equip.main==='dual_dagger'?'dagger':clip==='heavy'?'stowed_'+equip.main:equip.main,0,weapon.x,weapon.y)
      weapon.pivot.set(local.anchor[0],local.anchor[1])
      weapon.rotation+=local.angle
      const dy=Math.sin(weapon.rotation)
      const len=Math.hypot(local.tip[0]-clips[clip].frames[0].main[0],local.tip[1]-clips[clip].frames[0].main[1])
      if(clip==='heavy') weapon.y=Math.min(weapon.y,92-Math.max(len*dy,-15*dy))
      else if(len*dy>92-weapon.y) {
        const limit=Math.asin(Math.max(-1,(92-weapon.y)/len))
        weapon.rotation=Math.cos(weapon.rotation)<0?Math.PI-limit:limit
      }
    }
    weapon.visible=equip.enabled && equip.main!=='fist'
    glove.visible=equip.main==='cestus'
    if(glove.visible){show(glove,'cestus',0,pose.off[0],pose.off[1]);glove.pivot.set(32,50)}
    if(equip.main==='dual_dagger'&&equip.enabled){
      glove.visible=true
      show(glove,'dagger',0,pose.off[0],pose.off[1])
      glove.pivot.set(32,50);glove.angle=weapon.angle-30
    }
    if (off.visible) {
      // Grip the lower edge during the hand plant.
      off.pivot.y = Math.max(0, pose.off[1] + (equip.off==='big_shield'?20:14) - 95)
      show(off, equip.off, 0, pose.off[0], pose.off[1])
    }
    clothes.dress(weapon,'weapon',equip);clothes.dress(off,'off',equip)
    fittingsView.apply(original,pose,0,0,0,null,true)
    royal.draw(original,'idle',0,pose,true,false,pose.rotation,false,frame,projection)
  }

  function draw(equip: Equipment, action: Action | null, index: number,
                motion: Movement, step: number, facing: number, block: Guard | null, blockFrame: number, target?: number[], shieldAngle = 0, backward=false, launchAngle?:number, locomotionIndex?:number, lowerSample?:GaitSample,brace?:typeof guardPoses.great_axe[number]) {
    clearLocomotion()
    const gait=motion==='walk'||motion==='run'?motion:undefined
    const locomotionCarry=locomotionIndex!==undefined&&!!gait
    if(gait&&locomotionIndex!==undefined)step=carryFrame(gait,locomotionIndex,shoulders[gait].length)
    royal.setLocomotionCarry(locomotionCarry)
    const original=equip
    equip=royal.legacy(original)
    off.anchor.set(.5)
    resetArms()
    if(brace&&!action&&equip.enabled){
      manualPose(original,'mc_gs_down',0,motion,step,brace)
      return facing
    }
    if(block&&!action&&equip.enabled&&equip.main==='polearm'){
      const pose=block==='block_hold'?2:block==='block_start'?Math.min(1,blockFrame):blockFrame===-1?3:4
      manualPose(original,'mc_gs_down',0,motion,step,guardPoses.polearm[pose])
      return facing
    }
    if(action?.startsWith('mc_')){
      manualPose(original,action as keyof typeof manual.clips,index,motion,step)
      return facing
    }
    if(!action&&equip.enabled&&equip.main==='great_axe'){
      manualPose(original,'mc_ga_carry',0,motion,step)
      return facing
    }
    if(!action&&equip.enabled&&equip.main==='great_hammer'){
      const onGround=groundedMotion(motion)
      const walking=motion==='walk'||motion==='run'
      const drag=manual.clips.mc_gh_drag.frames.length
      const dragFrame=gait&&locomotionIndex!==undefined?carryFrame(gait,locomotionIndex,drag):step%drag
      manualPose(original,onGround?'mc_gh_drag':'mc_gh_air',onGround&&walking?dragFrame:0,motion,step)
      return facing
    }
    if(action?.startsWith('knife_')||!action&&equip.enabled&&equip.main==='dual_dagger'){
      knife(original,action as keyof typeof knives.clips|null,index,motion,step)
      return facing
    }
    if(action==='gs_slash'||action==='gs_thrust'||!action&&equip.main==='melee_2h'&&equip.enabled){
      great(original,action,index,motion,step,backward)
      return facing
    }
    weapon.visible = equip.enabled
    weapon.pivot.set(0)
    weapon.angle = 0
    off.pivot.set(0)
    legs.visible = !!action && motion !== 'idle' && !motion.startsWith('turn_')
    const resting = !action && equip.main === 'staff' && motion === 'idle'
    const clip = action ?? (resting ? 'staff_rest' : carry[family(equip.main)])
    const pose: Pose = clips[clip].frames[index]
    let dx = 0
    let dy = 0
    far.visible = near.visible = !action
    const guard = freeHand(equip.main)
    const wake = action + '_trail'
    trail.visible = (equip.main==='melee_1h'||equip.main==='melee_2h') && !!textures[wake+'/'+index]
    if (action && legs.visible) {
      ;[dx, dy] = offset(action, index, motion, step)
      show(legs, 'legs_' + motion, step)
      show(body, 'upper_' + clip, index, dx, dy)
    } else if (action) {
      show(body, clip, index)
    } else {
      const [x, y] = shoulders[motion][step]
      if (!resting) {
        dx = x - pose.shoulder[0]
        dy = y + 2 - pose.shoulder[1]
      }
      show(body, 'core_' + motion, step)
      // Match the braced guard pose at both ends of an attack.
      const braced = guard && motion === 'idle'
      if (block) show(far, block, blockFrame, braced ? 0 : dx, braced ? 0 : dy)
      else show(far, clip + '_far', 0, braced ? 0 : dx, braced ? 0 : dy)
      show(near, clip + '_near', 0, dx, dy)
    }
    if (trail.visible) show(trail, wake, index, dx, dy)
    body.scale.set(1)
    off.visible = guard && equip.off !== 'none'
    if (off.visible) {
      const arm = action ? body : far
      const grip = block ? actions[block].frames[blockFrame].off : pose.off
      show(off, equip.off, 0, grip[0] + arm.x, grip[1] + arm.y)
    }
    if(equip.off==='orb') off.y+=Math.round(2*Math.sin(performance.now()/235))-9
    const custom=attachment(equip.main,pose).anchor || equip.main==='fist'
    if(!custom)show(weapon, clip + '_gear', index, dx, dy)
    let aim=0
    if (action && target && Object.hasOwn(atlas,action)) {
      const angle = launchAngle??rotation(action,index,target,dx,dy)
      body.texture = part(action,index,legs.visible ? 2 : 1)
      near.visible = far.visible = true
      near.texture = part(action,index,3)
      far.texture = part(action,index,0)
      near.position.set(dx,dy)
      far.position.set(dx,dy)
      pivot(near,pose.shoulder,angle)
      aim=angle
      if(!custom)pivot(weapon,pose.shoulder,angle)
      if (action!=='wand_cast') pivot(far,pose.shoulder,angle)
    }
    attach(equip,pose,dx,dy,aim)
    if(action&&equip.main==='cestus'&&index>=2&&index<5){
      const a=attachment('cestus',pose)
      air.texture=textures.air
      air.position.copyFrom(weapon.position)
      air.rotation=a.angle
      air.width=Math.hypot(a.tip[0]-pose.main[0],a.tip[1]-pose.main[1])
      air.visible=true
    }
    if(action==='throw_star' && index>=3) weapon.visible=false
    if (block && (equip.off==='shield'||equip.off==='big_shield')) {
      if(equip.off==='big_shield' && motion==='idle'){
        body.scale.y=.94
        body.y=95*(1-body.scale.y)
        near.y+=3
        far.y+=3
        weapon.y+=3
      }
      const joint = [50,39]
      const grip = actions[block].frames[blockFrame].off
      const angle = shieldAngle-Math.atan2(grip[1]-joint[1],grip[0]-joint[0])
      const [x,y] = rotate(grip,joint,angle)
      off.position.set(far.x+x,far.y+y)
      off.rotation = shieldAngle
      pivot(far,joint,angle)
    }
    const depth = pose.behind ? root.getChildIndex(far) + 1 : root.children.length - 1
    if (root.getChildIndex(weapon) !== depth) root.setChildIndex(weapon, depth)
    const projection=locomotionCarry?undefined:fitBody(original)
    const lower=action&&legs.visible&&lowerSample&&projection&&canSplitAction(action,!!textures['upper_'+action+'/'+index])
      ?actionLower(original,lowerSample,projection):projection
    if(!locomotionCarry)clothes.dress(body,'body',equip)
    clothes.dress(legs,'legs',equip)
    clothes.dress(near,'near',equip);clothes.dress(far,'far',equip)
    clothes.dress(weapon,'weapon',equip);clothes.dress(off,'off',equip)
    fittingsView.apply(original,pose,dx,dy,aim,action,false,locomotionCarry)
    royal.draw(original,motion,step,pose,!!action,!!block,undefined,backward,index,lower,
      [clip+'/'+index,block?block+'/'+blockFrame:clip+'/'+index])
    return facing
  }
  return { root, off, weapon, draw, drawRoll, drawLocomotion, offset, rotation, dispose:()=>{locomotionParts.forEach(sprite=>sprite.destroy());covered.dispose();fittingsView.dispose();belowGround.forEach(texture=>texture.destroy(false));axeLights.forEach(texture=>texture.destroy(true));bends.forEach(t=>t.destroy(true));royal.dispose();clothes.dispose();parts.forEach(t=>t.destroy(false))} }
}
