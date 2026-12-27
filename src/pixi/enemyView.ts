import {arenaTools} from './arenaMode'
import {drawResonance} from './resonanceView'
import {bagSize,baseKey,instance,offSlot,slots,type Inventory} from './inventory'
import {hasModularBody,loadEnemyGear,loadModularBody,modularEnemyView,modularFrame,visualPreview} from './enemyModularView'
import skillFx from '../assets/enemies/skillFx.json'
import {liveSkills,skillFrame,skillTravelFacing,targetKind} from './enemyHumanoidSkills'
import dodgeClips from '../assets/enemies/dodge.json'
import {Assets,Container,Graphics,Rectangle,Sprite,Texture} from 'pixi.js'
import {switchTiming,type Enemy,type EnemyManager} from './enemies'

const bareEnemy:Inventory={level:1,items:[],positions:Array(bagSize+slots.length).fill(null),motion:"slash",heavy:"heavy"}
const naturalWarning={fire:0xff7845,water:0x64bdff,electric:0xffe55c,earth:0xc7a070,wind:0xb6faf0,ice:0xa4eaff}

const urls=import.meta.glob<string>('../assets/enemies/*.png',{query:'?url&no-inline',eager:true,import:'default'})
const frames=new Map<string,Record<string,Texture[]>>()
const skillTextures=new Map<string,Texture[]>()
const pending=new Map<string,Promise<void>>()

type DodgeClip = keyof typeof dodgeClips
const dodgeFrames = new Map<DodgeClip, Texture[]>()
const pendingDodges = new Map<DodgeClip, Promise<void>>()
function loadDodge(id: DodgeClip) {
 if(dodgeFrames.has(id))return Promise.resolve()
 const cached=pendingDodges.get(id)
 if(cached)return cached
 const clip=dodgeClips[id]
 const job=Assets.load<Texture>(urls['../assets/enemies/'+clip.file]).then(texture=>{
  texture.source.scaleMode='nearest'
  if(texture.width!==clip.width*clip.ms.length||texture.height!==clip.height)throw Error('Invalid dodge sheet: '+id)
  dodgeFrames.set(id,clip.ms.map((_,i)=>new Texture({source:texture.source,frame:new Rectangle(i*clip.width,0,clip.width,clip.height)})))
 }).finally(()=>pendingDodges.delete(id))
 pendingDodges.set(id,job)
 return job
}

type EffectName=keyof typeof skillFx
const effects=new Map<EffectName,Texture[]>()
const fxPending=new Map<EffectName,Promise<void>>()
function loadSkillFx(id:EffectName){
 if(effects.has(id))return Promise.resolve()
 const pending=fxPending.get(id)
 if(pending)return pending
 const spec=skillFx[id]
 const job=Assets.load<Texture>(urls['../assets/enemies/'+spec.file]).then(tex=>{
  tex.source.scaleMode='nearest'
  if(tex.width!==spec.width*spec.ms.length||tex.height!==spec.height)throw Error('Invalid VFX sheet: '+id)
  effects.set(id,spec.ms.map((_,index)=>new Texture({source:tex.source,frame:new Rectangle(index*spec.width,0,spec.width,spec.height)})))
 }).finally(()=>fxPending.delete(id))
 fxPending.set(id,job)
 return job
}

// Base frames are shared by skins even when several classes spawn together.
const basePending=new Map<string,Promise<void>>()
function loadBase({key,atlas}:ReturnType<Enemy["visualLoadout"]>){
 if(frames.has(key))return Promise.resolve()
 const existing=basePending.get(key)
 if(existing)return existing
 const clips:Record<string,Texture[]>={}
 async function complete(tasks:Promise<void>[]){
  const results=await Promise.allSettled(tasks)
  const failure=results.find(result=>result.status==='rejected')
  if(failure)throw failure.reason
 }
 const job=complete(Object.entries(atlas.states).map(async([id,c])=>{
  if(!c.ms.length||c.ms.some(ms=>!Number.isFinite(ms)||ms<=0))throw Error('Invalid enemy timeline: '+key+'/'+id)
  const list:Texture[]=clips[id]=[]
  await complete(c.sheets.map(async sheet=>{
   const path='../assets/enemies/'+key+'-'+sheet.file
   const t=await Assets.load<Texture>(urls[path])
   if(t.width<atlas.width*sheet.count||t.height!==atlas.height)throw Error('Invalid enemy sheet: '+path)
   t.source.scaleMode='nearest'
   for(let i=0;i<sheet.count;i++){
    list[sheet.first-1+i]=new Texture({source:t.source,frame:new Rectangle(i*atlas.width,0,atlas.width,atlas.height)})
   }
  }))
  if(list.length!==c.ms.length||c.ms.some((_,i)=>!list[i]))throw Error('Incomplete enemy clip: '+key+'/'+id)
 })).then(()=>{frames.set(key,clips)}).catch(error=>{
  for(const list of Object.values(clips))for(const frame of list)frame?.destroy(false)
  throw error
 }).finally(()=>basePending.delete(key))
 basePending.set(key,job)
 return job
}
function loadEnemyKit(e:Enemy,kit:Enemy["config"]["kit"]|"holster",inv?:NonNullable<Enemy['equipment']>['inv']){
 const visual=e.visualLoadout(kit,inv)
 const off=inv&&instance(inv,offSlot)
 const shield=off&&baseKey(off.definition)
 const guard=!visual.atlas.states.guard&&(shield==="shield"||shield==="big_shield")
  ?e.visualLoadout(shield==="big_shield"?"hammer":"sword",inv):undefined
 const loadKey=[visual.key,e.config.profile,guard?.key].join('/')
 const existing=pending.get(loadKey)
 if(existing)return existing
 const job=(hasModularBody(visual.key)?loadModularBody(visual.key):loadBase(visual)).then(async()=>{
  if(guard)await (hasModularBody(guard.key)?loadModularBody(guard.key):loadBase(guard))
  if(kit==='sword'&&(e.config.species==='Goblin'||e.config.species==='Orc')){
   const species=e.config.species==='Goblin'?'goblin':'orc'
   await Promise.all([loadDodge(`${species}_forward`),loadDodge(`${species}_backward`)])
  }
  if(e.config.profile==='Pink')await loadSkillFx('healing_pulse')
  if(visual.weapon&&['wand','staff_1h','staff'].includes(visual.weapon))await loadSkillFx('projectile_impact')
  if(hasModularBody(visual.key)&&kit==="sword")await Promise.all(["forward","backward"].map(d=>loadModularBody("dodge-"+e.config.species.toLowerCase()+"_"+d)))
  for(const skill of liveSkills){
   if(skill.classId!==e.config.profile||skill.weapon!==visual.weapon)continue
   const clip=skill.clips[e.config.species.toLowerCase()]
   const id=skill.id+'/'+e.config.species
   if(!clip)continue
   if(hasModularBody(visual.key))await loadModularBody("skill-"+e.config.species.toLowerCase()+"-"+skill.id)
   if(skillTextures.has(id))continue
   if(skill.fx)await loadSkillFx(skill.fx as EffectName)
   if(skill.id==='marksman.explosive_bolt')await loadSkillFx('projectile_impact')
   const list:Texture[]=[]
   await Promise.all(clip.sheets.map(async sheet=>{
    const tex=await Assets.load<Texture>(urls['../assets/enemies/'+sheet.file])
    tex.source.scaleMode='nearest'
    if(tex.width!==clip.width*sheet.count||tex.height!==clip.height)throw Error('Invalid skill texture: '+sheet.file)
    for(let i=0;i<sheet.count;i++)list[sheet.first-1+i]=new Texture({source:tex.source,frame:new Rectangle(i*clip.width,0,clip.width,clip.height)})
   }))
   skillTextures.set(id,list)
  }
 }).finally(()=>pending.delete(loadKey))
 pending.set(loadKey,job)
 return job
}
export async function loadEnemy(e:Enemy){
 const jobs:Promise<unknown>[]=[loadEnemyKit(e,e.config.kit,e.equipment?.inv)]
 if(e.equipment)jobs.push(loadEnemyGear(e.equipment.inv),loadModularBody(e.visualLoadout("holster").key))
 if(e.reserve){
  jobs.push(loadEnemyKit(e,e.reserve.kit,e.reserve.inv),loadEnemyKit(e,"holster"))
  jobs.push(loadEnemyGear(e.reserve.inv))
 }
 await Promise.all(jobs)
}
export function enemyView(back:Container){
 const actors=new Map<Enemy,Sprite>(),skillEffects=new Map<Enemy,Sprite>()
 const modular=new Map<Enemy,ReturnType<typeof modularEnemyView>>()
 const layer=new Container(),debug=new Graphics(),warning=new Graphics()
 const impacts=new Map<EnemyManager['skillImpacts'][number],Sprite>()
 back.addChild(warning,layer,debug)
 return (m:EnemyManager)=>{
  debug.clear();warning.clear()
  for(const [event,sprite] of impacts)if(!m.skillImpacts.includes(event)){sprite.destroy();impacts.delete(event)}
  for(const pool of m.poisonPools)if(pool.source.alive&&!pool.source.removed)
   warning.ellipse(pool.x,0,55,15).fill({color:0x8651bf,alpha:.3}).ellipse(pool.x,0,55,15).stroke({color:0xd099ff,width:1})
  for(const event of m.skillImpacts){
   const key=event.healing?'healing_pulse':'projectile_impact'
   const impactSpec=skillFx[key],impactFrames=effects.get(key)
   if(!impactFrames)continue
   let age=m.time-event.started
   const index=impactSpec.ms.findIndex(ms=>(age-=ms)<0)
   let sprite=impacts.get(event)
   if(index>=0){
    if(!sprite){sprite=new Sprite();impacts.set(event,sprite);layer.addChild(sprite)}
    sprite.texture=impactFrames[index]
    sprite.anchor.set(impactSpec.anchor[0]/impactSpec.width,impactSpec.anchor[1]/impactSpec.height)
    sprite.position.set(event.x,event.y)
   }else if(sprite)sprite.visible=false
  }
  for(const [e,view] of modular)if(e.removed){view.destroy();modular.delete(e)}
  for(const [e,sprite] of actors)if(e.removed){sprite.destroy();actors.delete(e)}
  for(const [e,sprite] of skillEffects)if(e.removed||!e.skill||!e.alive){sprite.destroy();skillEffects.delete(e)}
  for(const e of m.list){
   const switchAge=m.time-(e.switchStarted??-Infinity)
   const holster=switchAge>=switchTiming.holsterStart&&switchAge<switchTiming.holsterEnd?e.visualLoadout('holster'):undefined
   const atlas=frames.get(holster?.key??e.key)
   if(!e.ready)continue
   const species=e.config.species.toLowerCase()
   const dodgeId=(species+'_'+(e.dodgeDir===e.facing?'forward':'backward')) as DodgeClip
   const dodge=e.alive&&e.dodgeTime>=0&&e.config.kit==='sword'?dodgeFrames.get(dodgeId):undefined
   const skill=e.skill, skillClip=e.skillClip
   const skillTexture=skill&&skillClip?skillTextures.get(skill.definition.id+'/'+e.config.species)?.[skillFrame(skillClip,skill.elapsed)]:undefined
   const clip=skillTexture&&skillClip?skillClip:dodge?dodgeClips[dodgeId]:holster?.atlas??e.atlas
   let remaining=e.dodgeTime
   const dodgeFrame=dodge?dodgeClips[dodgeId].ms.findIndex(ms=>(remaining-=ms)<0):-1
   const guardHold=e.guardingSkill&&!skill&&e.guardVisual.atlas.states.guard?.hold?.[0]
   const guardTexture=guardHold?atlas?.guard?.[guardHold-1]:undefined
   const tex=skillTexture??dodge?.[dodgeFrame]??guardTexture??atlas?.[e.action]?.[e.frame]??Texture.EMPTY
   let sprite=actors.get(e)
   if(!sprite){
    sprite=new Sprite(tex)
    actors.set(e,sprite);layer.addChild(sprite)
   }
   sprite.texture=tex
   sprite.anchor.set(clip.anchor[0]/clip.width,clip.anchor[1]/clip.height)
   sprite.position.set(Math.round(e.x),0)
   sprite.scale.set(e.facing,1)
   sprite.alpha=e.hiddenUntil>m.time?.4:1
   sprite.tint=e.cast?0xffb8df:0xffffff
   const preview=arenaTools?visualPreview.get(e):undefined
   const inv=preview?.inv??e.equipment?.inv??(hasModularBody(e.key)?bareEnemy:undefined)
   const bodyKey=preview?.visual?.key??holster?.key??(guardHold?e.guardVisual.key:e.key)
   const action=preview?.action??(guardHold?"guard":e.action)
   const bodyRig=preview?.visual?.atlas??holster?.atlas??(guardHold?e.guardVisual.atlas:e.atlas)
   const bodyCount=bodyRig.states[action]?.ms.length
   const bodyFrame=preview?.frame??(guardHold?Number(guardHold)-1:e.frame)
   const skillIndex=skill&&skillClip?skillFrame(skillClip,skill.elapsed):0
   const pose=inv&&(preview?.pose?modularFrame(preview.pose.key,preview.pose.action,bodyFrame,preview.pose.count):
    preview?modularFrame(bodyKey,action,bodyFrame,bodyCount):
    skillTexture&&skill&&skillClip?(modularFrame("skill-"+species+"-"+skill.definition.id,"",skillIndex,skillClip.ms.length)??modularFrame(bodyKey,e.attackProfile,skillIndex,skillClip.ms.length)):
    dodge?modularFrame("dodge-"+dodgeId,dodgeId,dodgeFrame,dodge.length):
    modularFrame(bodyKey,action,bodyFrame,bodyCount))
   let view=modular.get(e)
   if(pose&&!view){view=modularEnemyView(layer);modular.set(e,view)}
   sprite.visible=!pose
   if(pose&&view&&inv)view.update(e,pose,inv,!!holster,sprite.tint,sprite.alpha,preview?.facing,preview?.anchors)
   else if(view)view.root.visible=false
   if(!e.alive)continue
   if(e.power&&(e.power.mode||e.power.marks.length||e.power.has(39)||e.power.live('trail')||e.power.live('winter'))){
    drawResonance(warning,e.power,-e.tall*.5)
    if(e.power.mode===4)warning.ellipse(e.x,0,e.radius+6,5).stroke({color:0x9876e0,alpha:.65,width:1})
   }
   if(skill?.released&&skill.definition.fx){
    const name=skill.definition.fx as EffectName
    const spec=skillFx[name],frames=effects.get(name)
    const from=skill.definition.impacts.filter(([start])=>start<=skill.elapsed).at(-1)?.[0]??skill.definition.release
    let elapsed=skill.elapsed-from
    const frame=spec.ms.findIndex(ms=>(elapsed-=ms)<0)
    let visual=skillEffects.get(e)
    if(frame>=0&&frames?.[frame]){
     if(!visual){visual=new Sprite();layer.addChild(visual);skillEffects.set(e,visual)}
     visual.visible=true
     visual.texture=frames[frame]
     visual.anchor.set(spec.anchor[0]/spec.width,spec.anchor[1]/spec.height)
     const definition=skill.definition
     const pose=skillClip?.poses[skillFrame(skillClip,from)]
     const muzzle=definition.profile==='P'?pose?.projectileOrigin:undefined
     const contactEffect=name==='punch_impact'||name==='shield_impact'||name==='blunt_impact'||name==='thrust_trail'
     const strikeOrigin=definition.id==='brawler.rapid_punch'&&from===definition.impacts[1]?.[0]
      ?pose?.off??pose?.effectOrigin:pose?.effectOrigin
     const point=muzzle??(contactEffect?strikeOrigin:undefined)
     let x=e.x,y=-e.tall*.43
     if(point&&skillClip){
      x+=(point[0]-skillClip.anchor[0])*e.facing
      y=point[1]-skillClip.anchor[1]
     }
     if(name==='shockwave'||name==='dodge_dust')y=0
     if(definition.id==='mage.elemental_burst'){x=skill.aimX;y=0}
     if(definition.id==='shaman.curse'){x=skill.aimX;y=skill.aimY}
     if(skill.ally){x=skill.ally.x;y=-skill.ally.tall*.5}
     visual.position.set(Math.round(x),Math.round(y))
     visual.scale.set(skillTravelFacing(definition.id,e.facing),1)
     if(muzzle)visual.rotation=Math.atan2(skill.aimY-y,Math.max(1,(skill.aimX-x)*e.facing))*e.facing
     else visual.rotation=0
    }else if(visual)visual.visible=false
   }
   if(e.naturalCast&&!e.active&&!e.hit&&e.frame+1<(e.clip.active?.[0]?.[0]??1)){
    const d=e.naturalCast
    if(d.action==='attack_stomp'){
     const pose=e.clip.poses[(e.clip.groundImpact??e.clip.active?.[0]?.[0]??1)-1]
     warning.ellipse(e.local(pose.suggestedCircle??pose.bodyRoot).x,0,88,24)
    }else if(d.action==='attack_tail'){
     const frames=e.clip.active?.[0]
     if(frames)for(const pose of e.clip.poses.slice(frames[0]-1,frames[1])){
      if(pose.tail){const point=e.local(pose.tail);warning.circle(point.x,point.y,26)}
     }
    }else if(d.radius)warning.ellipse(e.x,0,d.radius,d.radius*.35)
    else{
     const origin=d.action==='attack_fire_breath'?e.pose.mouth:e.pose.projectileOrigin
     const from=origin?e.local(origin).x:e.x
     const end=e.x+e.facing*d.range
     warning.moveTo(from,-3).lineTo(end,-3)
    }
    warning.stroke({color:d.element?naturalWarning[d.element]:0xffbf61,width:2})
   }
   if(skill&&!skill.released){
    const {shape,rangePx,radiusPx,angleDegrees,widthPx}=skill.definition.geometry
    const color=targetKind(skill.definition)==='enemy'?0xffb53d:0x67dfcc
    const outline=()=>{
     if(shape==='self')warning.circle(e.x,0,6)
     else if(shape==='single target')warning.circle(skill.ally?.x??skill.aimX,0,8)
     else if(shape.startsWith('circle'))warning.ellipse(skill.definition.id==='mage.elemental_burst'?skill.aimX:e.x,0,radiusPx??rangePx,(radiusPx??rangePx)*.35)
     else if(angleDegrees){
      const points=[e.x,0]
      for(let j=0;j<=16;j++){
       const a=(j/16-.5)*angleDegrees*Math.PI/180
       points.push(e.x+e.facing*Math.cos(a)*rangePx,Math.sin(a)*rangePx*.35)
      }
      warning.poly(points)
     }else{
      const end=e.x+rangePx*skillTravelFacing(skill.definition.id,e.facing)
      if(shape==='impact circle r32'){
       const point=e.x+e.facing*Math.max(0,Math.min(rangePx,(skill.aimX-e.x)*e.facing))
       warning.ellipse(point,0,radiusPx??32,(radiusPx??32)*.35)
      }
      warning.rect(Math.min(e.x,end),-(widthPx??4)/2,Math.abs(end-e.x),widthPx??4)
     }
    }
    outline();warning.stroke({color:0x321d2d,width:3})
    outline();warning.stroke({color,width:1})
   }
   if(arenaTools&&m.skillTest.showGeometry&&m.selected===e.id&&skill&&skillClip){
    const origin=skillClip.poses[skillFrame(skillClip,skill.elapsed)].projectileOrigin
    if(origin)debug.circle(e.x+(origin[0]-skillClip.anchor[0])*e.facing,origin[1]-skillClip.anchor[1],3).fill(0x72eaff)
    debug.moveTo(e.x,-2).lineTo(e.x+e.facing*skill.definition.geometry.rangePx,-2).stroke({color:0x72eaff,width:1})
   }
   if(arenaTools&&m.showState&&m.selected===e.id){
    const range=e.config.species==='Dragon'?Math.max(520,m.detection):m.detection
    debug.moveTo(e.x-range,-3).lineTo(e.x+range,-3).stroke({color:0x49bfff,width:2})
    if(e.slot)debug.circle(m.playerX+e.slot,-6,5).stroke({color:0xffd678,width:2})
    if(e.brain.threat)debug.moveTo(e.x,-e.tall).lineTo(e.x+e.brain.threat.side*24,-e.tall).stroke({color:0xff6040,width:3})
   }
   if(m.showBodies)for(const b of e.boxes)debug.rect(b.x,b.y,b.w,b.h).stroke({color:0x64efcf,width:1})
   if(m.showHits){const b=e.hitbox;if(b)debug.rect(b.x,b.y,b.w,b.h).fill({color:0xff483b,alpha:.45})}
   if(m.list.length>1&&e.hp<e.stats.maxHealth){
    const x=Math.round(e.x)-16,y=-e.tall-8
    debug.rect(x-1,y-1,34,5).fill(0x191326).rect(x,y,Math.ceil(e.hp*32/e.stats.maxHealth),3).fill(0xf86e69)
   }
  }
 }
}
