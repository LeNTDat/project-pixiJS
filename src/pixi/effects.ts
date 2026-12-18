import { Graphics, Rectangle, Sprite, Texture } from 'pixi.js'
import type { Equipment } from './combat'

// Pick the strongest saturated swatch from the equipped sprite once per texture.
function accent(texture: Texture) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(texture.source.resource as CanvasImageSource,0,0)
  const data = ctx.getImageData(0,0,texture.width,texture.height).data
  const counts = new Map<number,number>()
  let best = 0, color = 0xffffff
  for (let i=0; i<data.length; i+=4) {
    const [r,g,b] = [data[i],data[i+1],data[i+2]]
    const swatch = r*65536 + g*256 + b
    const count = (counts.get(swatch) ?? 0)+1
    counts.set(swatch,count)
    const score = count * data[i+3] * (Math.max(r,g,b)-Math.min(r,g,b))
    if (score > best) { best = score; color = swatch }
  }
  return color
}

export function createEffects(sheet: Texture, gear: Record<string,Texture>) {
  const back = new Graphics(), front = new Graphics()
  const colors = { orb:0x79edf7,big_shield:0xffcc59, shield: accent(gear['shield/0']), spellbook: accent(gear['spellbook/0']) }
  const shield = new Sprite(gear['shield/0'])
  shield.anchor.set(.5)
  shield.visible = false
  front.addChild(shield)
  const frames = Array.from({length:12}, (_,i) => new Texture({source:sheet.source,
    frame:new Rectangle(i%4*128,Math.floor(i/4)*128,128,128)}))
  const smoke = new Sprite(frames[0])
  smoke.anchor.set(.5,113/128)
  smoke.visible = false
  const mask = new Graphics()
  const ends = [80,150,220,290,360,440,520,610,700,800,900,1000]
  function death(ms: number, x: number, y: number, scale: number, facing: number) {
    const index = ends.findIndex(t => ms<t)
    smoke.visible = index >= 0
    if (index>=0) smoke.texture = frames[index]
    smoke.position.set(x,y)
    smoke.scale.set(scale)
    mask.clear()
    if (index<0 || index>=5) return null
    const recoil = [2,3,2,1,0][index]
    const drop = [1,2,4,6,8][index]
    const height = [89,79,68,48,18][index]
    mask.rect(x-90*scale,y+(drop-89)*scale,180*scale,height*scale).fill(0xffffff)
    return {x:x-facing*recoil*scale,y:y+drop*scale}
  }
  function guard(item: Equipment['off'], age: number, x: number, y: number, sign: number, scale: number, off: Sprite) {
    back.clear()
    front.clear()
    shield.visible = false
    if (item==='none') return
    const color = colors[item]
    const grow = Math.min(1,age/110)
    for (const layer of [back,front]) {
      layer.rotation = 0
      layer.position.set(x,y)
      layer.scale.set(sign*scale,scale)
    }
    if (item==='shield'||item==='big_shield') {
      shield.texture=gear[item+'/0']
      shield.visible = true
      shield.position.set(off.x-50+9*Math.cos(off.rotation),off.y-95+9*Math.sin(off.rotation))
      shield.scale.set(.45+grow*.6,1+grow*1.3)
      shield.alpha = .62
      front.position.set(x+sign*scale*shield.x,y+scale*shield.y)
      front.rotation = sign*off.rotation
      shield.position.set(0,0)
      shield.rotation = 0
      front.ellipse(0,0,8+grow*5,14+grow*18).stroke({color,width:2,alpha:.85})
    } else {
      const pulse = Math.sin(age/220)
      const r = 48+grow*5+pulse
      back.circle(0,-44,r).fill({color,alpha:.1})
      front.circle(0,-44,r).fill({color,alpha:.055}).stroke({color,width:1.5,alpha:.5+.08*pulse})
      front.moveTo((r-4)*Math.cos(3.6),-44+(r-4)*Math.sin(3.6))
        .arc(0,-44,r-4,3.6,4.25).stroke({color,width:2,alpha:.5})
    }
  }
  return { back,front,mask,smoke,death,guard,dispose:()=>frames.forEach(t=>t.destroy(false)) }
}
