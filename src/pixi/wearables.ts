import {Texture,type Sprite} from 'pixi.js'
import rig from '../assets/sets/rig.json'
import attachments from '../assets/sets/attachments.json'
import type {Equipment} from './combat'

const meta:Record<string,{palette:string,anchor:string|null}>=attachments
const palettes=Object.fromEntries(Object.entries(meta).map(([id,m])=>[id,m.palette.split(' ').map(h=>parseInt(h,16))]))
const shade:Record<number,number>={153:0,197:1,234:2,255:3}
type Role='body'|'near'|'far'|'legs'|'roll'|'weapon'|'off'
// Each authored rig layer retains its own pivot, offsets, depth and aim transform.
// Compile only visible cells. The shared source textures are never written to.
export function wardrobe(icons:Record<string,Texture>){
 const cache=new Map<string,Texture>()
 const originals=new WeakMap<Texture,Texture>()
 function dress(sprite:Sprite,role:Role,kit:Equipment){
  if(!sprite.visible)return
  const original=originals.get(sprite.texture)??sprite.texture
  sprite.texture=original
  const ids=kit.layers??{}
  const weapon=role==='weapon'||role==='off'
  const held=ids[role==='weapon'?'Main hand':'Off-hand']
  const armor=['Head','Chest','Hands','Legs','Feet'].map(k=>ids[k])
  if(weapon?!held:!armor.some(Boolean)&&!ids.Quiver&&!ids.Lining)return
  const key=[original.uid,role,...(weapon?[held]:[...armor,ids.Quiver,ids.Lining])].join('/')
  const prior=cache.get(key)
  if(prior){sprite.texture=prior;return}
  const {x:sx,y:sy,width:w,height:h}=original.frame
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')!
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(original.source.resource as CanvasImageSource,sx,sy,w,h,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h),a=pixels.data
  const solid=(x:number,y:number)=>x>=0&&x<w&&y>=0&&y<h&&a[4*(x+y*w)+3]>0
  const arm=role==='near'||role==='far'
  const roll=role==='roll'
  let cx=50,cy=20,score=0,foot=0
  const rows:number[][]=[]
  for(let y=0;y<h;y++){
   rows[y]=[]
   for(let x=0;x<w;x++)if(solid(x,y)){rows[y].push(x);foot=y}
  }
  // The head is the broadest uninterrupted circular region, also during rolls.
  if(!weapon&&!arm&&role!=='legs'){
   for(let y=12;y<(roll?87:45);y++)for(const x of rows[y]??[]){
    if(!solid(x-10,y)||!solid(x+10,y))continue
    let weight=0
    for(let j=-12;j<=12;j+=3)for(let i=-12;i<=12;i+=3)
      if(i*i+j*j<=170&&solid(x+i,y+j))weight++
    weight-=Math.abs(x-50)*.025+Math.abs(y-20)*.003
    if(weight>score){score=weight;cx=x;cy=y}
   }
  }
  const [head,chest,gloves,legs,boots]=armor
  for(let y=0;y<h;y++)for(const x of rows[y]){
   const i=4*(y*w+x),r=a[i],g=a[i+1]
   let id=held,s=shade[r]??1
   if(!weapon&&ids.Lining){
    // Preserve source coverage behind the seams of the independently drawn layers.
    const under=palettes[ids.Lining][s<2?0:1]
    a[i]=under>>16;a[i+1]=(under>>8)&255;a[i+2]=under&255
    continue
   }
   if(weapon){
    if(r<46&&g<48)continue
    s=r+g>405?5:r+g>320?4:r+g>230?3:r+g>160?2:1
    if((x+y)%13<2&&s>=2)s=4
   }else{
    const dy=y-cy,dx=x-cx
    const headPixel=!arm&&role!=='legs'&&score>43&&dx*dx+dy*dy<=221
    if(headPixel){
     if(!head)continue
     id=head
     if(dy>=1&&dy<=4&&dx>1)s=dx>7&&dy===2?5:0
     else if(dy===0||dy===-1||dx===1&&dy>0)s=4
    }else if(arm){
     id=y>=foot-7?gloves:chest
     if(y===foot-6||y===foot-12)s=4
    }else if(roll){
     id=y>foot-9?boots:Math.abs(dx)>16?legs:chest
    }else if(role==='legs'||y>=63){
     id=y>=foot-9?boots:legs
     if(y===foot-8||y===foot-18)s=4
    }else{
     id=Math.abs(dx)>10&&dy>20?gloves??chest:chest
     if(y===59||y===60||dy===19||dy===26+Math.floor(Math.abs(dx)/2))s=4
    }
   }
   if(!id||!palettes[id])continue
   const rgb=palettes[id][s]
   a[i]=rgb>>16;a[i+1]=(rgb>>8)&255;a[i+2]=rgb&255
  }
  ctx.putImageData(pixels,0,0)
  function icon(id:string,x:number,y:number,size:number){
   if(icons[id])ctx.drawImage(icons[id].source.resource as CanvasImageSource,x,y,size,size)
  }
  // Each side is sampled independently. Only stamp over an opaque source joint.
  function stamp(id:string|undefined,cell:number,x:number,y:number){
   if(!id||!solid(x,y)||!icons.worn)return
   const set=Number(/^set(\d+)_/.exec(id)?.[1]??16)
   const spec=rig[String(set) as keyof typeof rig]
   if(!spec?.cells.includes(cell))return
   ctx.drawImage(icons.worn.source.resource as CanvasImageSource,cell*16,(set-1)*16,16,16,x-spec.pivot[0],y-spec.pivot[1],16,16)
  }
  function joints(id:string|undefined,cell:number,y:number){
   const row=rows[y]??[]
   for(let j=0;j<row.length;){
    const start=row[j++]
    while(j<row.length&&row[j]===row[j-1]+1)j++
    const w=row[j-1]-start+1
    if(w>=13){stamp(id,cell,start+3,y);stamp(id,cell,start+w-4,y)}
    else if(w>=4)stamp(id,cell,start+(w>>1),y)
   }
  }
  if(!roll&&!weapon&&!arm&&foot>=80){
   joints(legs,3,foot-17);joints(boots,4,foot-5)
  }
  if(arm){
   const top=rows.findIndex(row=>row.length>=4)
   const mid=(y:number)=>rows[y]?.[Math.floor(rows[y].length/2)]
   if(top>=0)stamp(chest,0,mid(top+4),top+4)
   if(foot>top+10)stamp(gloves,2,mid(foot-3),foot-3)
  }
  if(role==='weapon'&&held&&/hammer|dagger|spear|staff_1h/.test(held))stamp(held,5,32,50)
  if(!weapon&&!arm&&role!=='legs'&&score>43){
   if(ids.Quiver&&!roll){ctx.globalCompositeOperation='destination-over';icon(ids.Quiver,cx-23,cy+6,26);ctx.globalCompositeOperation='source-over'}
   if(head){
    ctx.save();ctx.translate(cx,cy)
    if(roll)ctx.rotate(Math.atan2(cy-69,cx-50)+Math.PI/2)
    icon(head,-17,-17,34);ctx.restore()
   }
   if(chest&&!roll){
    const row=rows[cy+24]
    if(row?.length){
     const center=row[Math.floor(row.length/2)]
     stamp(chest,1,center,cy+24)
     const shoulder=rows[cy+19]
     if(shoulder?.length)stamp(chest,0,shoulder[0]+3,cy+19)
    }
   }
  }
  if(role==='off'&&held&&icons[held]){
   ctx.clearRect(0,0,w,h)
   const size=held.endsWith('orb')?20:w
   icon(held,Math.round((w-size)/2),Math.round((h-size)/2),size)
  }
  const result=Texture.from(canvas)
  result.source.scaleMode='nearest'
  cache.set(key,result);originals.set(result,original);sprite.texture=result
 }
 return {dress,dispose(){cache.forEach(t=>t.destroy(true));cache.clear()}}
}
