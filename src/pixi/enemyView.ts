import {Assets,Container,Graphics,Rectangle,Sprite,Texture} from 'pixi.js'
import type {Enemy,EnemyManager} from './enemies'

const urls=import.meta.glob<string>('../assets/enemies/*.png',{query:'?url&no-inline',eager:true,import:'default'})
const frames=new Map<string,Record<string,Texture[]>>()
const pending=new Map<string,Promise<void>>()

// A skin is immutable and shared across all actors, including later spawns.
export function loadEnemy(e:Enemy){
 const {key,atlas}=e
 if(frames.has(key))return Promise.resolve()
 const cached=pending.get(key)
 if(cached)return cached
 const clips:Record<string,Texture[]>={}
 const job=Promise.all(Object.entries(atlas.states).flatMap(([id,c])=>{
  const list:Texture[]=clips[id]=[]
  return c.sheets.map(async sheet=>{
   const path='../assets/enemies/'+key+'-'+sheet.file
   const t=await Assets.load<Texture>(urls[path])
   t.source.scaleMode='nearest'
   for(let i=0;i<sheet.count;i++){
    list[sheet.first-1+i]=new Texture({source:t.source,frame:new Rectangle(i*atlas.width,0,atlas.width,atlas.height)})
   }
  })
 })).then(()=>{frames.set(key,clips)}).finally(()=>pending.delete(key))
 pending.set(key,job)
 return job
}
export function enemyView(back:Container){
 const actors=new Map<Enemy,Sprite>()
 const layer=new Container(),debug=new Graphics()
 back.addChild(layer,debug)
 return (m:EnemyManager)=>{
  debug.clear()
  for(const [e,sprite] of actors)if(e.removed){sprite.destroy();actors.delete(e)}
  for(const e of m.list){
   const atlas=frames.get(e.key)
   if(!atlas||!e.ready)continue
   const tex=atlas[e.action][e.frame]
   let sprite=actors.get(e)
   if(!sprite){
    sprite=new Sprite(tex)
    sprite.anchor.set(e.atlas.anchor[0]/e.atlas.width,e.atlas.anchor[1]/e.atlas.height)
    actors.set(e,sprite);layer.addChild(sprite)
   }
   sprite.texture=tex
   sprite.position.set(Math.round(e.x),0)
   sprite.scale.set(e.facing,1)
   sprite.tint=e.cast?0xffb8df:0xffffff
   if(!e.alive)continue
   if(import.meta.env.DEV&&m.showState&&m.selected===e.id){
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
