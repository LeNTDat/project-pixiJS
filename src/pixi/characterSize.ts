import base from '../assets/characters/base/animations.json' with {type:'json'}
import shoulders from '../assets/characters/combat/shoulders.json' with {type:'json'}

// Idle frame 0, native rig coordinates. Ground is the exclusive bottom edge.
// Head ends at the neck seam. Limb points describe the resting bow pose.
export const characterSize = {
  size:base.size,
  ground:base.origin,
  top:6,
  height:base.origin[1]-6,
  head:{x:35,y:6,width:30,height:27},
  shoulder:shoulders.idle[0],
  pelvis:[50,65],
  nearArm:[[48,39],[48,52],[61,46]],
  farArm:[[53,39],[57,51],[67,46]],
  ankles:[[43,88],[57,88]],
  sole:base.origin[1]-1,
} as const

// Freeze the approved portrait projection. Leave fixed overflow for long weapons.
// Extra horizontal padding is a multiple of five to preserve the original pixel phase.
export const portraitFrame = {
  x:-32,y:-12,width:base.size+64,height:base.size+24,
  scale:4/5, anchorX:46,groundY:base.origin[1]
} as const
export function portraitRect(anchorX:number=portraitFrame.anchorX){
  const {x,y,width,height,scale,groundY}=portraitFrame
  return [
    Math.round(anchorX-(base.origin[0]-x)*scale),
    Math.round(groundY-(base.origin[1]-y)*scale),
    width*scale,height*scale
  ] as const
}
