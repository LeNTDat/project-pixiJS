import {moveMaterial,materialNames,restoreTreasure,wallet,materialSlots} from '../pixi/treasure'
import {itemArt} from '../pixi/armor'
import {active} from '../pixi/legend'
import {qualityOf} from '../pixi/equipmentData'
import {ItemStats} from './ItemStats'
import { describe } from '../pixi/itemDetails'
import { useEffect, useState, useRef } from 'react'
import { baseKey,equipment, bagSize, bonuses, definition, fits, fullMessage, instance, reservedOff, offSlot, slots, transfer, weights } from '../pixi/inventory'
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
  const [stash,setStash]=useState(false)
  const [materialFocus,setMaterialFocus]=useState<number|null>(null)
  const treasure=restoreTreasure(inv.treasure),coins=wallet(treasure.copper)
  const save=useStoreData(s=>s.setInventory)
  const player=useStoreData(s=>s.training.player)
  const gameplay=useStoreData(s=>s.gameplay)
  const details=(i:number)=>describe(baseKey(instance(inv,i)?.definition??''),player,gameplay,equipment(inv),instance(inv,i))
  const load=weights(inv,derive(player,undefined,bonuses(inv)))
  const gesture=useRef<{pointer:number,x:number,y:number,moved:boolean,source:string}|null>(null)
  const ghost=useRef<HTMLImageElement>(null)
  const [drag,setDrag]=useState<number|null>(null)
  const [focus,setFocus]=useState<number|null>(null)
  const [menu,setMenu]=useState<number|null>(null)
  const [mode,setMode]=useState<'actions'|'choose'|'details'|'ring'>('actions')
  const [compare,setCompare]=useState(false)
  useEffect(()=>{
    const held=new Set<string>()
    const reset=()=>{held.clear();setCompare(false)}
    const key=(e:KeyboardEvent)=>{
      if(e.code!=='AltLeft'&&e.code!=='AltRight')return
      e.preventDefault()
      if(e.type==='keyup')held.delete(e.code)
      else if(!e.repeat)held.add(e.code)
      setCompare(held.size>0)
    }
    reset()
    const control=new AbortController()
    const opts={capture:true,signal:control.signal}
    window.addEventListener('keydown',key,opts)
    window.addEventListener('keyup',key,opts)
    window.addEventListener('blur',reset,opts)
    document.addEventListener('visibilitychange',reset,opts)
    return ()=>control.abort()
  },[inv])
  const [notice,setNotice]=useState('')
  const entries=inv.positions.map((_,i)=>i)
  const used=inv.positions.slice(0,bagSize).filter(Boolean).length
  const selected=menu??focus
  const selectedItem=selected===null?undefined:instance(inv,selected)
  const color=selectedItem?qualityOf(selectedItem).color:undefined
  const info=selected===null?undefined:definition(inv,selected)
  const point=menu===null?[0,0]:locationOf(menu)
  useEffect(()=>{
    function cancel(){gesture.current=null;setDrag(null);setMenu(null)}
    window.addEventListener('blur',cancel)
    document.addEventListener('visibilitychange',cancel)
    return ()=>{window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',cancel)}
  },[])
  const containers={
    equipment:{kind:'equipment',accepted:['equipment'],select:open,drop:move},
    materials:{kind:'materials',accepted:['material'],select:setMaterialFocus,drop:(from:number,to:number)=>{
      const next=moveMaterial(treasure,from,to)
      if(next===treasure)return
      save({...inv,treasure:next})
      setMaterialFocus(to)
    }}
  }
  function bindings(i:number,icon:string|null,{kind,accepted,select,drop}:typeof containers[keyof typeof containers],type:string):React.ButtonHTMLAttributes<HTMLButtonElement>&{'data-slot':number,'data-container':string}{
    const identity=kind==='materials'?JSON.stringify(treasure.materials[i]):inv.positions[i]??''
    return {
      'data-slot':i,'data-container':kind,draggable:false,
      onPointerDown:e=>{
        if(gesture.current||!icon || e.button!==0 || !e.isPrimary)return
        e.currentTarget.setPointerCapture(e.pointerId)
        gesture.current={source:identity,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
      },
      onPointerMove:e=>{
        const g=gesture.current
        if(!g || g.pointer!==e.pointerId || !(e.buttons&1))return
        if(!g.moved && Math.hypot(e.clientX-g.x,e.clientY-g.y)<5)return
        g.moved=true
        setDrag(i)
        setMenu(null)
        setNotice('')
        if(ghost.current && icon){
          ghost.current.src=image(icon)
          ghost.current.style.left=e.clientX+'px'
          ghost.current.style.top=e.clientY+'px'
        }
      },
      onPointerUp:e=>{
        const g=gesture.current
        if(!g || g.pointer!==e.pointerId)return
        gesture.current=null
        setDrag(null)
        if(g.source!==identity)return
        if(!g.moved){select(i);return}
        const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-slot]')
        const target=document.elementFromPoint(e.clientX,e.clientY)
        if(kind==='equipment'&&target?.classList.contains('status-overlay')){
          const below=document.elementsFromPoint(e.clientX,e.clientY).find(n=>!n.closest('.status-overlay'))
          const hud=document.querySelector('.resources')?.getBoundingClientRect()
          if(hud&&e.clientX>=hud.left&&e.clientX<=hud.right&&e.clientY>=hud.top&&e.clientY<=hud.bottom)return
          if(below?.matches('.character-stage canvas'))discard(i)
        }
        if(cell && cell!==e.currentTarget && cell.dataset.container===kind && accepted.includes(type))drop(i,Number(cell.dataset.slot))
      },
      onLostPointerCapture:()=>{gesture.current=null;setDrag(null)},
      onPointerCancel:()=>{gesture.current=null;setDrag(null)},
    }
  }
  function move(from:number,to:number) {
    setMenu(null)
    setDrag(null)
    const result=to<0?fullMessage:locked && (from>=bagSize||to>=bagSize)?'Finish the action first':transfer(inv,from,to)
    if(typeof result==='string'){setNotice(result);return}
    setNotice('')
    setFocus(to)
    save(result)
  }
  function discard(index:number){
    setMenu(null)
    if((locked&&index>=bagSize)||!useStoreData.getState().dropItem(index,inv.positions[index]!))setNotice('Cannot drop now')
    else setNotice('Dropped · E to recover')
  }
  function open(i:number) {
    if(drag!==null)return
    setNotice('')
    setMenu(instance(inv,i)?i:null)
    if(mode!=='details'||menu===null)setMode('actions')
  }
  function cell(i:number) {
    const [x,y]=locationOf(i)
    const item=instance(inv,i), def=definition(inv,i)
    const q=item&&qualityOf(item)
    const reserved=i===offSlot && reservedOff(inv)
    const hint=reserved?'Reserved by two-handed weapon':def?def.name+' / '+(def.weight*(active(item)==='CT05'?.75:1))+' wt':'Empty'
    const name=i<bagSize?'Inventory '+(i+1):slots[i-bagSize]
    const invalid=!stash&&drag!==null && ((locked && (drag>=bagSize||i>=bagSize)) || typeof transfer(inv,drag,i)==='string')
    const tile=!stash&&drag!==null && i!==drag ? invalid?'invalid':'valid':selected===i?'hover':'slot'
    const icon=reserved?'lock':item?'item-'+itemArt(item):i>=bagSize?'placeholder-'+(i-bagSize+1):null
    return <button key={i} type="button" className="item-cell" aria-label={name+' / '+hint} title={details(i)||hint}
      style={{...(i<bagSize?{}:{...xy(x,y),width:34/5.04+'%'}),boxShadow:q?.color?'inset 0 0 0 2px '+q.color:undefined,backgroundImage:(q?.tint?'linear-gradient('+q.tint+','+q.tint+'),':'')+'url('+image(tile)+')'}}
      {...bindings(i,item?icon:null,containers.equipment,'equipment')}
      onMouseEnter={()=>{if(drag===null && menu===null){setFocus(i);setNotice('')}}}
      onClick={e=>{if(e.detail===0)open(i)}} onContextMenu={e=>{e.preventDefault();open(i)}}>
      {icon && <img alt="" draggable={false} src={image(icon)} style={{width:item?'79%':'52%'}}/>}
    </button>
  }
  const compatible=menu===null?[]:entries.slice(0,bagSize).filter(i=>{
    const def=definition(inv,i)
    return def && typeof transfer(inv,i,menu)!=='string'
  })
  return <div className="status-overlay" onContextMenu={e=>e.preventDefault()} onMouseDown={e=>{if(!(e.target as HTMLElement).closest('.item-menu,.item-cell'))setMenu(null)}}>
    <section className="inventory-panel" role="dialog" aria-label="Inventory">

      <button className="bag-close" aria-label="Close inventory" onClick={close}/>
      <canvas width="100" height="100" aria-label="Equipped character"/>
      <section className="backpack-panel" aria-label={stash?'Material stash':'Backpack'}>
        <div className="backpack-toolbar">
          <nav aria-label="Inventory tabs">{['BACKPACK','MATERIALS'].map((tab,i)=><button
            key={tab} type="button" aria-pressed={stash===Boolean(i)} onClick={()=>{
              setMenu(null);setFocus(null);setNotice('');gesture.current=null;setDrag(null);setMaterialFocus(null);setStash(Boolean(i))
            }}><img className="backpack-tab-label" alt={tab} src={image('tab-'+tab.toLowerCase())}/></button>)}</nav>
          <strong>{stash?treasure.materials.filter(Boolean).length:used} / {stash?materialSlots:bagSize}</strong>
        </div>
        <div className="backpack-grid">{stash?Array.from({length:materialSlots},(_,i)=>{
          const row=treasure.materials[i],name=row?materialNames[row.id]:'Empty'
          return <button type="button" className="item-cell material-cell" key={i}
            aria-label={row?name+' ×'+row.count:'Empty material slot '+(i+1)}
            title={row?name+' · '+row.count+' / 99':name}
            style={{backgroundImage:'url('+image(materialFocus===i?'hover':'slot')+')'}}
             {...bindings(i,row?'item-'+row.id:null,containers.materials,'material')}
            onClick={e=>{if(e.detail===0)setMaterialFocus(i)}} onMouseEnter={()=>{if(drag===null)setMaterialFocus(i)}}>
            {row&&<><img src={image('item-'+row.id)} alt=""/><b>{row.count}</b></>}
          </button>
        }):entries.slice(0,bagSize).map(cell)}</div>
        <div className="bag-info" role="status">
          {stash?<><strong>{materialFocus!==null&&treasure.materials[materialFocus]?materialNames[treasure.materials[materialFocus]!.id]:'Materials'}</strong>
            <div>{materialFocus!==null&&treasure.materials[materialFocus]?treasure.materials[materialFocus]!.count+' / 99 per stack':'Select a stack to inspect'}</div></>:
            <><strong style={{color:notice?undefined:color}}>{notice || (info?info.name:'Select an item')}</strong>
              <div>{info && !notice ? (info.twoHanded?'Two-handed':info.slot)+' · '+(info.weight*(active(selectedItem)==='CT05'?.75:1))+' WT':'Drag to move · Right-click for options'}</div></>}
        </div>
        <footer className="inventory-wallet" aria-label="Wallet">{Object.entries(coins).map(([id,total])=>
          <span key={id}><img src={image('item-'+id)} alt={id}/>{total}</span>)}</footer>
      </section>
      {entries.slice(bagSize).map(cell)}
      <div className="bag-load" title={'Equipped '+load.equipped+' / Inventory '+load.bag+' / '+(load.ratio*100).toFixed(1)+'%'}>
        {load.total} / {load.capacity} WT · {load.category}
      </div>
      {menu!==null && info && <div className={mode==="details"?"item-menu inspect":"item-menu"} style={mode==="details"?undefined:xy(Math.min(341,point[0]+32),Math.min(165,point[1]))}>
        {mode==='details'?<ItemStats index={menu} compare={compare} icon={image('item-'+itemArt(selectedItem!))}/>:<strong style={{color}}>{info.name}</strong>}
        {(mode==='actions'||mode==='details') && (menu<bagSize?
          <button onClick={()=>info.slot==='Ring'?setMode('ring'):move(menu,entries.find(i=>i>=bagSize && fits(info,i))!)}>Equip</button>:
          <><button onClick={()=>move(menu,inv.positions.slice(0,bagSize).indexOf(null))}>Unequip</button>
            <button onClick={()=>setMode('choose')}>Change Equipment</button></>)}
        {mode==='actions' && <button onClick={()=>setMode('details')}>View Details</button>}
        {(mode==='actions'||mode==='details')&&<button onClick={()=>discard(menu)}>Drop</button>}
        {mode==='ring' && slots.map((slot,i)=>fits(info,i+bagSize)&&<button key={slot} onClick={()=>move(menu,i+bagSize)}>{slot}</button>)}
        {mode==='choose' && <select aria-label="Compatible items" value="" onChange={e=>move(Number(e.target.value),menu)}>
          <option value="" disabled>{compatible.length?'Choose item':'No compatible items'}</option>
          {compatible.map(i=><option value={i} key={i}>{definition(inv,i)!.name}</option>)}
        </select>}
        <button onClick={()=>setMenu(null)}>Close</button>
      </div>}
    </section>
    <img ref={ghost} hidden={drag===null} alt="" className="bag-ghost" />
  </div>
}
