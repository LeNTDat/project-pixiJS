export type Gait = 'walk'|'run'

export function canSplitAction(clip:string,hasUpper:boolean){
  return hasUpper&&!/^(mc_|knife_|gs_)/.test(clip)
}

export function groundedGait(state:string,alive:boolean,disabled:boolean):Gait|undefined{
  return alive&&!disabled&&(state==='walk'||state==='run')?state:undefined
}
