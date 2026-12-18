import { describe } from '../pixi/itemDetails'
import { useEffect, useState, useRef } from 'react'
import { equipment, bagSize, bonuses, definition, fits, fullMessage, instance, lockedOff, offSlot, slots, transfer, weights } from '../pixi/inventory'
import { derive } from '../pixi/rules'
import { useStoreData } from '../stores/storeData'
import './Inventory.css'

const images=import.meta.glob<string>('../assets/inventory/*.png',{eager:true,import:'default',query:'?url'})
const image=(name:string)=>images['../assets/inventory/'+name+'.png']
const coords=[[28,80],[28,127],[28,174],[28,221],[28,268],[186,80],[186,127],[186,174],[186,221],[81,244],[131,244]]
const xy=(x:number,y:number)=>({left:x/5.04+'%',top:y/3.32+'%'})
const locationOf=(i:number)=>i<bagSize ? [272+i%4*48,81+Math.floor(i/4)*48] : coords[i-bagSize]

export default function InventoryPanel({close,locked}:{close:()=>void,locked:boolean}) {
  const inv=useStoreData(s=>s.inventory)
  const save=useStoreData(s=>s.setInventory)
  const player=useStoreData(s=>s.training.player)
  const gameplay=useStoreData(s=>s.gameplay)
  const details=(i:number)=>describe(instance(inv,i)?.definition??'',player,gameplay,equipment(inv))
  const load=weights(inv,derive(player,undefined,bonuses(inv)))
  const gesture=useRef<{pointer:number,x:number,y:number,moved:boolean}|null>(null)
  const ghost=useRef<HTMLImageElement>(null)
  const [drag,setDrag]=useState<number|null>(null)
  const [focus,setFocus]=useState<number|null>(null)
  const [menu,setMenu]=useState<number|null>(null)
  const [mode,setMode]=useState<'actions'|'choose'|'details'|'ring'>('actions')
  const [notice,setNotice]=useState('')
  const entries=inv.positions.map((_,i)=>i)
  const used=inv.positions.slice(0,bagSize).filter(Boolean).length
  const selected=menu??focus
  const info=selected===null?undefined:definition(inv,selected)
  const point=menu===null?[0,0]:locationOf(menu)
  useEffect(()=>{
    function cancel(){gesture.current=null;setDrag(null);setMenu(null)}
    window.addEventListener('blur',cancel)
    document.addEventListener('visibilitychange',cancel)
    return ()=>{window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',cancel)}
  },[])
  function move(from:number,to:number) {
    setMenu(null)
    setDrag(null)
    const result=to<0?fullMessage:locked && (from>=bagSize||to>=bagSize)?'Finish the action first':transfer(inv,from,to)
    if(typeof result==='string'){setNotice(result);return}
    setNotice('')
    setFocus(to)
    save(result)
  }
  function open(i:number) {
    if(drag!==null)return
    setNotice('')
    setMenu(instance(inv,i)?i:null)
    setMode('actions')
  }
  function cell(i:number) {
    const [x,y]=locationOf(i)
    const item=instance(inv,i), def=definition(inv,i)
    const reserved=i===offSlot && lockedOff(inv)
    const hint=reserved?'Reserved by two-handed weapon':def?def.name+' / '+def.weight+' wt':'Empty'
    const name=i<bagSize?'Inventory '+(i+1):slots[i-bagSize]
    const invalid=drag!==null && ((locked && (drag>=bagSize||i>=bagSize)) || typeof transfer(inv,drag,i)==='string')
    const tile=drag!==null && i!==drag ? invalid?'invalid':'valid':selected===i?'hover':'slot'
    const icon=reserved?'lock':item?'item-'+item.definition:i>=bagSize?'placeholder-'+(i-bagSize+1):null
    return <button key={i} type="button" className="item-cell" aria-label={name+' / '+hint} title={details(i)||hint}
      style={{...xy(x,y),width:(i<bagSize?42:34)/5.04+'%',backgroundImage:'url('+image(tile)+')'}}
      data-slot={i} draggable={false}
      onPointerDown={e=>{
        if(!item || e.button!==0 || !e.isPrimary)return
        e.currentTarget.setPointerCapture(e.pointerId)
        gesture.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
      }}
      onPointerMove={e=>{
        const g=gesture.current
        if(!g || g.pointer!==e.pointerId || !(e.buttons&1))return
        if(!g.moved && Math.hypot(e.clientX-g.x,e.clientY-g.y)<5)return
        g.moved=true
        setDrag(i)
        setMenu(null)
        setNotice('')
        if(ghost.current && item){
          ghost.current.src=image('item-'+item.definition)
          ghost.current.style.left=e.clientX+'px'
          ghost.current.style.top=e.clientY+'px'
        }
      }}
      onPointerUp={e=>{
        const g=gesture.current
        if(!g || g.pointer!==e.pointerId)return
        gesture.current=null
        setDrag(null)
        if(!g.moved){open(i);return}
        const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-slot]')
        if(cell && cell!==e.currentTarget)move(i,Number(cell.dataset.slot))
      }}
      onLostPointerCapture={()=>{gesture.current=null;setDrag(null)}}
      onPointerCancel={()=>{gesture.current=null;setDrag(null)}}
      onMouseEnter={()=>{if(drag===null && menu===null){setFocus(i);setNotice('')}}}
      onClick={e=>{if(e.detail===0)open(i)}} onContextMenu={e=>{e.preventDefault();open(i)}}>
      {icon && <img alt="" draggable={false} src={image(icon)} style={{width:item?'79%':'52%'}}/>}
    </button>
  }
  const compatible=menu===null?[]:entries.slice(0,bagSize).filter(i=>{
    const def=definition(inv,i)
    return def && fits(def,menu)
  })
  return <div className="status-overlay" onContextMenu={e=>e.preventDefault()} onMouseDown={e=>{if(!(e.target as HTMLElement).closest('.item-menu,.item-cell'))setMenu(null)}}>
    <section className="inventory-panel" role="dialog" aria-label="Inventory">
      <button className="bag-close" aria-label="Close inventory" onClick={close}/>
      <canvas width="100" height="100" aria-label="Equipped character"/>
      <strong className="bag-count">{used} / {bagSize}</strong>
      {entries.map(cell)}
      <div className="bag-load" title={'Equipped '+load.equipped+' / Inventory '+load.bag+' / '+(load.ratio*100).toFixed(1)+'%'}>
        {load.total} / {load.capacity} WT · {load.category}
      </div>
      <div className="bag-info" role="status">
        <strong>{notice || (info?info.name:'Select an item')}</strong>
        <div>{info && !notice ? (info.twoHanded?'Two-handed':info.slot)+' · '+info.weight+' WT':'Drag to move · Right-click for options'}</div>
      </div>
      {menu!==null && info && <div className="item-menu" style={xy(Math.min(341,point[0]+32),mode==='details'?28:Math.min(194,point[1]))}>
        <strong>{info.name}</strong>
        {mode==='actions' && (menu<bagSize?
          <button onClick={()=>info.slot==='Ring'?setMode('ring'):move(menu,entries.find(i=>i>=bagSize && fits(info,i))!)}>Equip</button>:
          <><button onClick={()=>move(menu,inv.positions.slice(0,bagSize).indexOf(null))}>Unequip</button>
            <button onClick={()=>setMode('choose')}>Change Equipment</button></>)}
        {mode==='actions' && <button onClick={()=>setMode('details')}>View Details</button>}
        {mode==='details' && <div>{details(menu)}<br/>{menu<bagSize?'In backpack':'Equipped'}</div>}
        {mode==='ring' && slots.map((slot,i)=>fits(info,i+bagSize)&&<button key={slot} onClick={()=>move(menu,i+bagSize)}>{slot}</button>)}
        {mode==='choose' && <select aria-label="Compatible items" value="" onChange={e=>move(Number(e.target.value),menu)}>
          <option value="" disabled>{compatible.length?'Choose item':'No compatible items'}</option>
          {compatible.map(i=><option value={i} key={i}>{definition(inv,i)!.name}</option>)}
        </select>}
        <button onClick={()=>setMenu(null)}>Cancel</button>
      </div>}
    </section>
    <img ref={ghost} hidden={drag===null} alt="" className="bag-ghost" />
  </div>
}
