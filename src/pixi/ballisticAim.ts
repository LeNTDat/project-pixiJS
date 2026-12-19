import ranged from '../assets/characters/combat/ranged.json' with {type:'json'}
import {ballistics} from './balance.ts'
import {launch} from './trajectory.ts'
import {rotate} from './aim.ts'

export type Launcher=keyof typeof ballistics
export const aimTransitionMs=100
// Right-facing art. The loaded shaft is horizontal in both source frames.
// Pixel centers, measured at the leading opaque texel. Recoil frames have empty rails.
const loaded={
 bow:{pose:ranged.bow_aim.frames[0],tip:[78.5,39.5]},
 crossbow:{pose:ranged.crossbow_fire.frames[0],tip:[88.5,44.5]}
}
export function launcher(clip:string|null):Launcher|undefined{
 if(clip==='bow_draw'||clip==='bow_aim'||clip==='bow_release')return 'bow'
 if(clip==='crossbow_fire')return 'crossbow'
}
export function blendAngle(from:number,to:number,t:number){
 const u=Math.max(0,Math.min(1,t))
 return from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*u*u*(3-2*u)
}

// Solve in facing-local coordinates with +Y down. At time t, removing gravity
// leaves the rotated vector (tipX + speed*t, tipY) relative to the shoulder.
// The squared-distance residual has one positive minimum. Bisect up to that
// minimum for the earliest crossing, even when the target is almost vertical.
export function ballisticAim(kind:Launcher,target:number[],dx=0,dy=0,speed:number=ballistics[kind].speed){
 const {pose,tip}=loaded[kind],pivot=pose.shoulder
 const g=ballistics[kind].gravity
 const x=target[0]-pivot[0]-dx,y=target[1]-pivot[1]-dy
 const u=tip[0]-pivot[0],v=tip[1]-pivot[1]
 const residual=(t:number)=>(u+speed*t)**2+v*v-x*x-(y-g*t*t/2)**2
 const origin=(angle:number)=>{
  const [px,py]=rotate(tip,pivot,angle)
  return [px+dx,py+dy]
 }
 let angle=0,reachable=false
 if(residual(0)>=0){
  // Inside the stock there is no forward intercept. Aim outwards, never
  // reverse the projectile back through the shooter to hit an interior point.
  if(Math.hypot(x,y)>1e-6)angle=Math.atan2(y,x)-Math.atan2(v,u)
 }else{
  let low=0,high=2*(speed/g+Math.sqrt(2*Math.hypot(x,y)/g))
  for(let i=0;i<36;i++){
   const t=(low+high)/2
   if(speed*(u+speed*t)+g*t*(y-g*t*t/2)>0)low=t
   else high=t
  }
  if(residual(high)>=-1e-7){
   reachable=true
   low=0
   for(let i=0;i<40;i++){
    const t=(low+high)/2
    if(residual(t)<0)low=t
    else high=t
   }
   angle=Math.atan2(y-g*high*high/2,x)-Math.atan2(v,u+speed*high)
  }else{
   // Keep the existing tangent fallback, refining its moving muzzle.
   angle=Math.atan2(y,x)
   for(let i=0;i<8;i++){
    const [px,py]=origin(angle)
    const vel=launch(target[0]-px,target[1]-py,speed,g,1)
    angle=Math.atan2(vel.vy,vel.vx)
   }
  }
 }
 const vx=speed*Math.cos(angle),vy=speed*Math.sin(angle)
 return {origin:origin(angle),angle:Math.atan2(vy,vx),vx,vy,reachable}
}
