import {ballisticAim,launcher} from './ballisticAim'
import {fittings} from './standard'
import knives from '../assets/knives/rig.json'
import sword from '../assets/greatsword/rig.json'
import {characterSize} from './characterSize'
import {royalView} from './royalView'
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
    air.visible=glove.visible=false
    glove.rotation=0
    for (const sprite of [near,far,weapon,off]) {
      sprite.rotation = 0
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
  root.addChild(trail, off, far, glove, legs, body, near, weapon,air)
  const fittingsView=fittings(textures,root,weapon,off,glove)
  const royal=royalView(root,icons,body,near,far,weapon,off)
  function show(sprite: Sprite, name: string, index: number, x = 0, y = 0) {
    if(import.meta.env.DEV&&!textures[name+'/'+index])throw Error('Missing '+name+'/'+index)
    sprite.texture = textures[name + '/' + index]
    sprite.position.set(x, y)
  }
  // The same pelvis offset applies to both hand attachments and event origins.
  function offset(action: Action, index: number, motion: Movement, step: number) {
    if(action?.startsWith('knife_')||action==='gs_slash'||action==='gs_thrust'){
      const [x,y]=shoulders[motion][step]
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
    const id=({knives:5000,trails:6000,gsBlades:1000,gsArms:2000,gsEffects:3000} as Record<string,number>)[name]+index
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
  function bend(lean:number,shoulder:number){
    if(!lean)return
    const src=body.texture,key=[src.uid,lean,shoulder].join('/')
    if(!bends.has(key)){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=100
      const ctx=canvas.getContext('2d')!,image=src.source.resource as CanvasImageSource
      for(let y=0;y<100;y++){
        const t=Math.min(1,Math.max(0,(y-shoulder-5)/24))
        const shift=Math.round(lean*(1-t*t*(3-2*t)))
        const row=(x:number)=>ctx.drawImage(image,src.frame.x,src.frame.y+y,100,1,x,y,100,1)
        // Retain the back edge under the stretched shoulder.
        if(t>0&&t<1)row(shift-Math.round(2*Math.sin(Math.PI*t)))
        row(shift)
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
    clothes.dress(body,'body',under)
    bend(pose.lean,y)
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
    royal.draw(kit,motion,step,pose,!!clip,false,undefined,false,index)
  }
  function great(kit:Equipment,action:'gs_slash'|'gs_thrust'|null,index:number,motion:Movement,step:number,backward:boolean){
    const pose=action?sword.clips[action].frames[index]:sword.carry
    const [x,y]=shoulders[motion][step],dx=x-50,dy=y-35
    body.scale.set(1)
    show(body,'core_'+motion,step)
    const under=royal.legacy(kit)
    clothes.dress(body,'body',under)
    legs.visible=false
    bend(pose.lean,y)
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
    royal.draw(kit,motion,step,pose,true,false,undefined,backward,index)
  }
  function drawRoll(equip: Equipment, frame: number) {
    const original=equip
    equip=royal.legacy(original)
    off.anchor.set(.5)
    resetArms()
    const pose = actions.roll.frames[frame]
    far.visible = near.visible = trail.visible = legs.visible = false
    body.scale.set(1)
    show(body, 'roll', frame)
    clothes.dress(body,'roll',equip)
    weapon.visible = equip.enabled
    off.visible = freeHand(equip.main) && equip.off !== 'none'
    if (!equip.enabled && !off.visible){royal.draw(original,'idle',0,pose,true,false,pose.rotation);return}
    if(equip.main==='melee_2h'){
      glove.visible=false
      blade(original)
      const [,,x,y,angle]=hips.stow_heavy[frame]
      weapon.pivot.set(44,16)
      weapon.angle=angle+180
      weapon.position.set(x,Math.min(y,87-Math.ceil(44*Math.abs(Math.sin(weapon.rotation)))))
      root.setChildIndex(weapon,1)
      royal.draw(original,'idle',0,pose,true,false,pose.rotation)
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
    royal.draw(original,'idle',0,pose,true,false,pose.rotation)
  }

  function draw(equip: Equipment, action: Action | null, index: number,
                motion: Movement, step: number, facing: number, block: Guard | null, blockFrame: number, target?: number[], shieldAngle = 0, backward=false, launchAngle?:number) {
    const original=equip
    equip=royal.legacy(original)
    off.anchor.set(.5)
    resetArms()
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
    clothes.dress(body,'body',equip);clothes.dress(legs,'legs',equip)
    clothes.dress(near,'near',equip);clothes.dress(far,'far',equip)
    clothes.dress(weapon,'weapon',equip);clothes.dress(off,'off',equip)
    fittingsView.apply(original,pose,dx,dy,aim,action)
    royal.draw(original,motion,step,pose,!!action,!!block,undefined,backward,index)
    return facing
  }
  return { root, off, draw, drawRoll, offset, rotation, dispose:()=>{fittingsView.dispose();bends.forEach(t=>t.destroy(true));royal.dispose();clothes.dispose();parts.forEach(t=>t.destroy(false))} }
}
