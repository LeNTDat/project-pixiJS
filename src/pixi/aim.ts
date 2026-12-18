import type { Point } from './rules.ts'

export function cursorFacing(dx: number, previous: number, zone: number) {
  return Math.abs(dx) <= zone ? previous : Math.sign(dx)
}

export function unit(x: number, y: number, fallback: number): Point {
  const length = Math.hypot(x,y)
  return length > 1e-8 ? { x:x/length, y:y/length } : { x:fallback, y:0 }
}

// Both vectors point outward from the defender, in unmirrored world space.
export function shieldCovers(facing: number, aim: Point, incoming: Point, arc: number) {
  const length = Math.hypot(incoming.x,incoming.y)
  return length > 0 && incoming.x*facing >= 0 &&
    aim.x*incoming.x + aim.y*incoming.y >= (Math.cos(arc*Math.PI/360)-1e-10)*length
}

export function rotate(point: number[], pivot: number[], angle: number) {
  const x = point[0]-pivot[0], y = point[1]-pivot[1]
  const c = Math.cos(angle), s = Math.sin(angle)
  return [pivot[0]+x*c-y*s,pivot[1]+x*s+y*c]
}

// Solve the sight line through an offset muzzle while rotating the whole grip rig.
// Inside the rig's reach the projectile still converges on the captured point.
export function rigAngle(target: number[], pivot: number[], tip: number[], barrel: number) {
  const x = target[0]-pivot[0], y = target[1]-pivot[1]
  const lateral = (tip[1]-pivot[1])*Math.cos(barrel)-(tip[0]-pivot[0])*Math.sin(barrel)
  const distance = Math.max(Math.hypot(x,y),Math.hypot(tip[0]-pivot[0],tip[1]-pivot[1]),1)
  return Math.atan2(y,x)-barrel-Math.asin(lateral/distance)
}
