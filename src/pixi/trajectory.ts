import {contactFraction,type Box,type Point} from './rules.ts'

// World Y increases downward. Solve the quadratic in flight time squared.
// Rationalizing the smaller root also covers vertical and very short shots.
export function launch(dx:number,dy:number,speed:number,g:number,facing:number){
  const r=Math.hypot(dx,dy)
  if(!r)return {vx:facing*speed,vy:0}
  const b=speed*speed+g*dy
  const disc=b*b-g*g*r*r
  if(disc<0){
    // Tangent to the envelope at the requested horizontal distance.
    const angle=Math.atan2(speed*speed,g*Math.abs(dx))
    return {vx:Math.sign(dx)*speed*Math.cos(angle),vy:-speed*Math.sin(angle)}
  }
  const t=Math.sqrt(2*r*r/(b+Math.sqrt(disc)))
  return {vx:dx/t,vy:dy/t-g*t/2}
}

export function fly(p:Point&{vx:number,vy:number,gravity?:number},seconds:number,box:Box,radius:number,offset={x:0,y:0}){
  const g=p.gravity??0
  const count=g?Math.max(1,Math.ceil(seconds*120)):1
  let start={x:p.x+offset.x,y:p.y+offset.y}
  let hit:number|false=false
  for(let i=1;i<=count;i++){
    const f=i/count,t=f*seconds
    const next={x:p.x+p.vx*t+offset.x*(1-f),y:p.y+(p.vy+g*t/2)*t+offset.y*(1-f)}
    const u=contactFraction(start,next,box,radius)
    if(u!==false){hit=(i-1+u)/count;break}
    start=next
  }
  const dt=seconds*(hit===false?1:hit)
  p.x+=p.vx*dt
  p.y+=(p.vy+g*dt/2)*dt
  p.vy+=g*dt
  return hit
}
