import {Assets,type Texture} from 'pixi.js'
import standard from '../assets/standard/rig.json'
import cells from '../assets/armor/cells.json'
import type {Equipment} from './combat'
import type {ItemInstance} from './equipmentData'

export const armorCells:Record<number,Record<string,number[]>>=cells
const ids:Record<string,number>={Iron:21,Steel:22,Platinum:23,Mithril:24,Orichalcum:25,Adamantite:26}
export const owners=['Head','Chest','Legs','Hands','Feet']
export function artwork(kit:Equipment,slot:string){
 const key=kit.layers?.[slot]
 if(!key)return 0
 const id=Number(/^set(\d+)_/.exec(key)?.[1])
 if(id===1||id===2)return id
 if(!owners.includes(slot))return 0
 return id?(armorCells[id]?id:0):ids[kit.armor?.[slot]??'Iron']??0
}
export const itemArt=(it:ItemInstance)=>(it.definition==='Seal'&&it.material!=='Iron'||owners.includes(it.definition)||Object.hasOwn(standard.rows,it.definition)||it.definition==='melee_2h'&&it.material!=='Iron')?it.material.toLowerCase()+'-'+it.definition:it.definition
const urls=import.meta.glob<string>('../assets/armor/*.png',{eager:true,query:'?url',import:'default'})
const pending=new Map<number,Promise<Texture>>()
export function armorTexture(id:number){
 if(!pending.has(id))pending.set(id,Assets.load<Texture>(urls['../assets/armor/'+id+'.png']).then(t=>{
  t.source.scaleMode='nearest'
  return t
 }))
 return pending.get(id)!
}
