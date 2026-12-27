// Shared by the legacy core raster and armor anchors. Sample the same scanline
// and rear/front stance segment as the visible source body.
export function bodyRow(y:number,shoulder:number,lean:number,dip:number,stance?:number[]){
  const t=Math.min(1,Math.max(0,(y-shoulder-5)/24))
  const shift=Math.round(lean*(1-t*t*(3-2*t)))
  const landing=Math.round(y+dip*(1-Math.min(1,Math.max(0,(y-shoulder-5)/53))))
  const [hip=0,front=0,rear=0,width=1]=stance??[]
  const lower=Math.max(0,Math.min(1,(y-66)/27))
  const pelvis=hip*Math.max(0,Math.min(1,(y-43)/18))
  if(stance&&y>=67){
    const split=50+Math.round(2*lower)
    return {landing,t,width:100,x:0,split,
      rear:Math.round(pelvis*(1-lower)+rear*lower),
      front:Math.round(pelvis*(1-lower)+front*lower)}
  }
  const w=stance&&y>=25?Math.round(100*width):100
  return {landing,t,width:w,x:shift+Math.round(pelvis)+(100-w)/2,split:0,rear:0,front:0}
}

export function projectBody(point:number[],shoulder:number,lean:number,dip:number,stance?:number[]){
  const [x,y]=point
  const row=bodyRow(y,shoulder,lean,dip,stance)
  const drawnX=row.split?x+(x<row.split?row.rear:row.front):row.x+x*row.width/100
  return [Math.round(drawnX),row.landing]
}
