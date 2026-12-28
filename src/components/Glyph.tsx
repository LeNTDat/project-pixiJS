import {config,type Meter,type Status} from '../pixi/status'
import type {Channel} from '../pixi/elements'
const masks={
  "physical": "03070e1c385020",
  "fire": "08182a6b7f3e1c",
  "earth": "081c3663417f00",
  "electric": "0e1c387e0c1830",
  "wind": "06097e007c120c",
  "ice": "492a1c7f1c2a49",
  "water": "081c1c3e7f3e1c",
  "poison": "3e7f49497f361c",
  "burn": "081a3e361c007f",
  "ignite": "08491c3e1c4908",
  "slow": "41361c0041361c",
  "confuse": "3e63030e0c000c",
  "paralyze": "2a1c773e771c2a",
  "blind": "413e556b553e41",
  "frozen": "7f63495549637f",
  "wet": "22147722081c08",
  "bind": "3054482a091506",
  "trembling": "002a5555552a00",
  "overbalance": "03131c38140a21"
}
const colors=['#dfebff','#ff8247','#daac67','#ffe45c','#7af2ba','#aaf3ff','#68adff','#a8dc60','#ff9759','#ff6334','#80c8ff','#c890ff','#f3dd58','#ac98ce','#9beaff','#679cff','#e5a870','#f99faf','#f28978']
export function Glyph({id}:{id:Channel|Status}){
  const color=colors[Object.keys(masks).indexOf(id)]
  return <svg width="14" height="14" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-label={id} style={{display:'inline',verticalAlign:'middle'}}>
    {Array.from({length:49},(_,n)=>{
      const row=parseInt(masks[id].slice(2*Math.floor(n/7),2*Math.floor(n/7)+2),16)
      return (row&(64>>(n%7)))?<rect key={n} x={n%7} y={Math.floor(n/7)} width="1" height="1" fill={n<7?'#fff4ce':color}/>:null
    })}
  </svg>
}
export function MeterView({meter:m,compact=false}:{meter:Meter,compact?:boolean}){
  const c=config[m.key]
  return <div title={c.name+' · '+c.effect}><Glyph id={m.key}/> {!compact&&c.name} {m.left?compact?(m.left/1000).toFixed(1)+'s':Math.ceil(m.left)+' ms':Math.ceil(m.value)+'%'}
    {!compact&&<progress max={m.left?c.duration:100} value={m.left||m.value}/>}</div>
}
