import guardArms from '../assets/guard/arms.png'
import manualArms from '../assets/manual-combo/arms.png'
import manualEffects from '../assets/manual-combo/effects.png'
import manual from '../assets/manual-combo/rig.json'
import knives from '../assets/knives/arms.png'
import trails from '../assets/knives/trails.png'
import air from '../assets/force.png'
import blades from '../assets/greatsword/blades.png'
import arms from '../assets/greatsword/arms.png'
import effects from '../assets/greatsword/effects.png'
import {Assets, Texture} from 'pixi.js'
import clips from '../assets/characters/base/animations.json'
const equipmentUrls = import.meta.glob<string>('../assets/characters/combat/*/*.png', {
  eager: true, query: '?url', import: 'default',
})

export async function loadTexture(url: string, width = clips.size, height = clips.size) {
  const texture = await Assets.load<Texture>(url)
  if (texture.width !== width || texture.height !== height) {
    throw new Error(`Expected ${width}x${height}, received ${texture.width}x${texture.height}`)
  }
  texture.source.scaleMode = 'nearest'
  return texture
}

export async function loadEquipment() {
  const entries = await Promise.all(Object.entries(equipmentUrls).map(async ([file, url]) => {
    const [, name, frame] = file.match(/combat\/(\w+)\/frame_(\d+)\.png$/)!
    const attachment = name === 'shield' || name === 'spellbook'
    const texture = name==='orb'||name==='big_shield'?await loadTexture(url,24,40):attachment ? await loadTexture(url, 24, 28) : await loadTexture(url)
    return [name + '/' + (Number(frame) - 1), texture] as const
  }))
  const gear=Object.fromEntries(entries)
  ;[gear.gsBlades,gear.gsArms,gear.gsEffects]=await Promise.all([loadTexture(blades,96,224),loadTexture(arms,800,800),loadTexture(effects,1200,1200)])
  gear.knives=await loadTexture(knives,800,900)
  gear.trails=await loadTexture(trails,500,700)
  gear.guardArms=await loadTexture(guardArms,800,2000)
  gear.manualArms=await loadTexture(manualArms,800,manual.armHeight)
  gear.manualEffects=await loadTexture(manualEffects,1600,manual.effectHeight)
  gear.air=await loadTexture(air,26,16)
  return gear
}

const strips=import.meta.glob<string>('../assets/standard/*.png',{query:'?url',import:'default',eager:true})
export async function loadStrips(gear:Record<string,Texture>,ids?:string[]){
  await Promise.all(Object.entries(strips).map(async ([path,url])=>{
    const key=path.split('/').pop()!.slice(0,-4)
    if(gear['standard/'+key]||ids&&!ids.includes(key))return
    const texture=await Assets.load<Texture>(url)
    texture.source.scaleMode='nearest'
    gear['standard/'+key]=texture
  }))
}
