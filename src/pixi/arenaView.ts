import {enemyView} from './enemyView'
import {standardCell} from './standard'
import { Assets, Container, Graphics, Sprite, Text, Rectangle, Texture } from 'pixi.js'
import { body, targetBox, type Encounter, type Fighter, type Projectile } from './encounter'
import { dodging, shots, type Box, type Owner } from './rules'

const urls = import.meta.glob<string>('../assets/projectiles/*.png', {
  eager: true, query: '?url', import: 'default',
})

const slimeFrames: Texture[] = []
export async function loadShots() {
  const strip = await Assets.load<Texture>(new URL('../assets/enemies/slime_projectile.png', import.meta.url).href)
  strip.source.scaleMode = 'nearest'
  if (!slimeFrames.length) {
    for (let i = 0; i < 6; i++) {
      slimeFrames.push(new Texture({source: strip.source, frame: new Rectangle(i * 352, 0, 352, 216)}))
    }
  }
  return Object.fromEntries(await Promise.all(Object.values(shots).map(async ({ image }) => {
    const texture = await Assets.load<Texture>(urls['../assets/projectiles/' + image + '.png'])
    texture.source.scaleMode = 'nearest'
    return [image, texture] as const
  })))
}

export function createArenaView(textures: Record<string, Texture>,gear:Record<string,Texture>={}) {
  const back = new Container()
  const front = new Container()
  const dummy = new Graphics()
  const marks = new Graphics()
  const debug = new Graphics()
  const flying = new Container()
  const sprites = new Map<Projectile, Sprite>()
  const labels = new Map<Owner, { text: Text, time: number }>()
  back.addChild(dummy, marks)
  const enemies=enemyView(back)
  front.addChild(flying, debug)
  // Wooden practice target. Its outline is independent of the damage box.
  dummy.rect(-20,-5,40,5).rect(-5,-68,10,65).rect(-25,-55,50,7).fill(0x754332)
  dummy.rect(-17,-5,34,2).rect(-4,-42,3,36).rect(-24,-54,48,2).fill(0xcf8651)
  dummy.rect(-12,-86,24,20).rect(-15,-64,30,37).fill(0x563330)
  dummy.rect(-10,-84,20,16).rect(-13,-62,26,32).fill(0xc6804b)
  dummy.rect(-10,-84,20,4).rect(-13,-62,26,4).rect(-13,-34,26,3).fill(0xf1ba72)
  dummy.rect(-11,-78,22,4).rect(-10,-55,20,20).fill(0x943d3c)
  dummy.rect(-7,-52,14,14).fill(0xffdd9d).rect(-4,-49,8,8).fill(0xc5453a)
  function feedback(owner: Owner, message: string) {
    let label = labels.get(owner)
    if (!label) {
      const text = new Text({ text: '', style: { fontFamily: 'monospace', fontSize: 11,
        fontWeight: 'bold', stroke: { color: 0x101523, width: 2 }, fill: 0xffffff } })
      text.anchor.set(.5,1)
      front.addChild(text)
      label = { text, time: 0 }
      labels.set(owner,label)
    }
    label.text.style.fill = message.startsWith('CRIT') ? 0xffcb59 : 0xffffff
    label.text.text = message
    label.time = 850
  }
  function render(arena: Encounter, player: Fighter, width: number, ground: number, scale: number,
    ms: number, flags: { hits: boolean, bodies: boolean, guard: boolean, projectiles: boolean }) {
    for (const layer of [back,front]) {
      layer.position.set(width / 2,ground)
      layer.scale.set(scale)
    }
    const x = arena.dummyX
    dummy.visible=marks.visible=arena.enemies.dummy
    enemies(arena.enemies)
    dummy.x = x
    dummy.alpha = arena.vitals.dummyHealth ? 1 : .3
    marks.clear().rect(x-21,-97,42,5).fill(0x0d1221)
      .rect(x-20,-96,40*arena.vitals.dummyHealth/arena.target.maxHealth,3).fill(0xf37d67)
    if (arena.warning) {
      const dir = arena.aim
      marks.rect(x-2,-115,4,10).rect(x-2,-103,4,3).fill(0xffbd51)
      marks.rect(x-20,-91,40*(1-arena.warning/Math.min(arena.config.interval,arena.config.warning)),2).fill(0xffbd51)
      marks.moveTo(x+18*dir,-43).lineTo(x+dir*width/scale,-43).stroke({color:0xffac55,width:1,alpha:.6})
    }
    debug.clear()
    const box = (b: Box, color: number) => debug.rect(b.x,b.y,b.w,b.h).stroke({color,width:1})
    if (flags.bodies) {
      box(body(player), dodging(player.rollMs, arena.stats) ? 0xffcd57 : 0x76efc7)
      if(arena.enemies.dummy)box(targetBox(x),0x76efc7)
    }
    if (flags.guard && player.guard !== 'none') {
      const y = player.y-player.height/2
      if (player.guard==='spellbook'||player.guard==='orb') debug.circle(player.x,y,53).stroke({color:0x91cfff,width:1})
      else if (player.aim && player.arc) {
        const a = Math.atan2(player.aim.y,player.aim.x*player.facing)
        const half = player.arc*Math.PI/360
        for (const edge of [Math.max(-Math.PI/2,a-half),Math.min(Math.PI/2,a+half)])
          debug.moveTo(player.x,y).lineTo(player.x+player.facing*55*Math.cos(edge),y+55*Math.sin(edge)).stroke({color:0x91cfff,width:1})
      }
    }
    if (flags.hits && arena.blade) {
      const { hand, tip, radius } = arena.blade
      debug.moveTo(hand.x,hand.y).lineTo(tip.x,tip.y).stroke({ width: radius*2, color:0xff694e,alpha:.65 })
    }
    for (const [p,s] of sprites) if (!arena.shots.includes(p)) {
      s.destroy()
      sprites.delete(p)
    }
    for (const p of arena.shots) {
      const spec = shots[p.kind]
      let sprite = sprites.get(p)
      if (!sprite) {
        sprite = new Sprite(p.kind==='shuriken'&&p.material&&gear['standard/shuriken']?standardCell(gear,'shuriken',p.material):textures[spec.image])
        sprite.anchor.set(p.kind==='shuriken'?.5:p.gravity&&p.owner==='player'?1-.5/sprite.width:spec.cost ? 1-(spec.radius+.5)/sprite.width : 1,.5)
        sprite.rotation = Math.atan2(p.vy,p.vx)
        sprites.set(p,sprite)
        flying.addChild(sprite)
      }
      if (p.source?.config.species === 'Slime') {
        sprite.texture = slimeFrames[Math.floor((5 - p.lifetime) * 1000 / 80) % slimeFrames.length]
        sprite.anchor.set(132 / 352, 112 / 216)
        sprite.scale.set(.5)
      }
      if(p.gravity)sprite.rotation=Math.atan2(p.vy,p.vx)
      if(p.kind==='shuriken') sprite.rotation+=ms*.025
      if(p.gravity&&p.owner==='player')sprite.position.set(p.x,p.y)
      else sprite.position.set(Math.round(p.x), Math.round(p.y))
      if (flags.projectiles) debug.circle(p.x,p.y,spec.radius).stroke({color:0xffcd57,width:1})
    }
    for (const [owner,label] of labels) {
      label.time -= ms
      label.text.visible = label.time > 0 && (owner==='player'||arena.enemies.dummy)
      label.text.alpha = Math.min(1,Math.max(0,label.time/220))
      const y = owner === 'player' ? player.y-player.height-4 : -100
      label.text.position.set(owner === 'player' ? player.x : x,Math.max(-ground/scale+15,y-(850-label.time)/50))
    }
  }
  return { back, front, render, feedback, clear: () => labels.forEach(label => { label.time=0 }) }
}

