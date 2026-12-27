import {Texture} from 'pixi.js'
import coverage from '../assets/characters/locomotion-v2/coverage.json'

type Point=number[]
type Leg={side:'far'|'near',hip:Point,knee:Point,ankle:Point,foot?:Point,sole:number}
export type BodyCoverage={head?:number[],feet?:number[],center?:Point,pelvis?:Point,steps?:(Leg|null)[]}
export type BodyProjection={head?:Point,pelvis?:Point,legs?:BodyCoverage['steps'],project:(point:Point)=>Point,projectLeg:(point:Point)=>Point}
export const coverageOf=(key:string)=>(coverage as Record<string,BodyCoverage>)[key]

export function coverageTextures(){
  const cache=new Map<string,Texture>()
  function omit(source:Texture,region:BodyCoverage|undefined,head:boolean,feet:boolean){
    const spans=[head?region?.head:undefined,feet?region?.feet:undefined].filter(Boolean) as number[][]
    if(!spans.length)return source
    const key=[source.uid,head,feet].join('/')
    const prior=cache.get(key)
    if(prior)return prior
    const {x,y,width,height}=source.frame
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d')!
    ctx.drawImage(source.source.resource as CanvasImageSource,x,y,width,height,0,0,width,height)
    for(const span of spans)for(let i=0;i<span.length;i+=2){
      const start=span[i]
      ctx.clearRect(start%width,Math.floor(start/width),span[i+1],1)
    }
    const texture=Texture.from(canvas)
    texture.source.scaleMode='nearest'
    cache.set(key,texture)
    return texture
  }
  return {omit,dispose:()=>cache.forEach(texture=>texture.destroy(true))}
}
