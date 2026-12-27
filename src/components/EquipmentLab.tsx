import {itemArt} from '../pixi/armor'
import {useEffect,useRef,useState} from 'react'
import {builds,draft,grant,level,library,sample} from '../pixi/lab'
import {sets,traits} from '../pixi/content'
import {pool,requirement,type Trait} from '../pixi/legend'
import {bagSize,catalog,equipRequirement,instance,slots,type Inventory} from '../pixi/inventory'
import {category,eligible,properties,enchantPool,materials,rarities,type Material,type Rarity,type Grade} from '../pixi/equipmentData'
import {useStoreData} from '../stores/storeData'
import {ItemStats} from './ItemStats'
import {Worn} from './Relics'
import './EquipmentLab.css'

const tabs=['Item Library','Item Generator','Trait Lab','Set Library','Character Preview'] as const
type Tab=typeof tabs[number]
const images=import.meta.glob<string>('../assets/inventory/item-*.png',{eager:true,import:'default',query:'?url'})
const icon=(k:string)=>images['../assets/inventory/item-'+k+'.png']
const tiers=(Object.keys(rarities) as Rarity[]).filter(k=>!('reserved' in rarities[k]))
const distinct=(arr:string[])=>[...new Set(arr)].sort().map(n=><option key={n}>{n}</option>)
const initial={key:'melee_1h',material:'Iron' as Material,grade:'C' as Grade,rarity:'COMMON' as Rarity,trait:'random',state:'ACTIVE' as Trait['state']}
type Recipe=typeof initial
function generate(r:Recipe){
 const trait=r.trait==='random'?'random':r.trait?{id:r.trait,state:r.state,progress:0}:undefined
 return draft(r.key,r,trait)
}
const notifyPortrait=()=>window.dispatchEvent(new Event('lab-portrait'))

export default function EquipmentLab({locked}:{locked:boolean}){
 const inv=useStoreData(s=>s.inventory)
 const dialog=useRef<HTMLDialogElement>(null)
 const [tab,setTab]=useState<Tab>('Item Library')
 const [message,setMessage]=useState(''),[error,setError]=useState(false)
 const [query,search]=useState(''),[kind,filter]=useState(''),[slot,filterSlot]=useState(''),[tier,filterTier]=useState('')
 const [recipe,setRecipe]=useState(initial)
 const [item,setItem]=useState(()=>generate(initial))
 const [setId,chooseSet]=useState(1),[pieces,count]=useState(sets[0].pieces.length)
 const [target,selectTarget]=useState(bagSize+slots.indexOf('Main hand'))
 const [ring,selectRing]=useState('')
 const [reverse,turn]=useState(false)
 const selected=sets.find(s=>s.id===setId)!
 const def=catalog[recipe.key]
 const current=instance(inv,target)
 const used=inv.positions.slice(0,bagSize).filter(Boolean).length
 const entries=library(query,kind,slot,tier)
 const groups=new Map<string,typeof entries>()
 for(const row of entries){
  const group=row[1].group??category(row[1])
  if(!groups.has(group))groups.set(group,[])
  groups.get(group)!.push(row)
 }
 function report(text:string,bad=false){setMessage(text);setError(bad)}
 function change(patch:Partial<Recipe>){
  const next={...recipe,...patch}
  const fixedItem=catalog[next.key]
  if(fixedItem.fixedRarity){next.rarity=fixedItem.fixedRarity;next.material='Iron';next.grade='C'}
  if(next.key!==recipe.key||next.rarity!=='LEGENDARY'){next.trait='random';next.state='ACTIVE'}
  try{setItem(generate(next));setRecipe(next);report('')}
  catch(e){report((e as Error).message,true)}
 }
 function select(key:string){
  change({key,rarity:catalog[key].setId?'SET':recipe.rarity==='SET'?'COMMON':recipe.rarity})
 }
 function narrow(q:string,k:string,s:string,r:string){
  search(q);filter(k);filterSlot(s);filterTier(r)
  const rows=library(q,k,s,r)
  const row=rows.find(([id])=>id===recipe.key)??rows[0]
  if(!row)return
  const [key,d]=row
  const rarity=d.setId?'SET':(r as Rarity)||(recipe.rarity==='SET'?'COMMON':recipe.rarity)
  if(key!==recipe.key||rarity!==recipe.rarity)change({key,rarity})
 }
 function visit(t:Tab){
  if(t==='Set Library'&&def.setId!==setId)select(selected.pieces[0].id)
  if(t==='Item Library'&&tab!==t&&(!entries.some(([id])=>id===recipe.key)||tier&&tier!==recipe.rarity))narrow('','','','')
  report('');setTab(t)
  if(t==='Trait Lab'&&(def.setId||recipe.rarity!=='LEGENDARY')){
   change({key:def.fixedRarity?'melee_1h':def.setId?def.baseKey!:recipe.key,rarity:'LEGENDARY',trait:'random'})
  }
 }
 function apply(fn:(v:Inventory)=>Inventory,success:string,gear=true){
  if(gear&&locked)return report('Finish the current action first.',true)
  const s=useStoreData.getState()
  try{
   const next=fn(s.inventory)
   const target={...next,qualification:s.training.player}
   for(let index=bagSize;index<next.positions.length;index++){
    const item=instance(next,index)
    if(!item||next.positions[index]===s.inventory.positions[index])continue
    const error=equipRequirement(target,item)
    if(error)throw Error(catalog[item.definition].name+' · '+error)
   }
   s.setInventory(next);report(success);return true
  }
  catch(e){report((e as Error).message,true)}
 }
 function give(equip:boolean){
  const dest=def.slot==='Ring'&&ring?Number(ring):undefined
  if(apply(v=>grant(v,item,equip,dest),def.name+(equip?' equipped.':' added to backpack.'),equip)){
   setItem(generate(recipe))
  }
 }
 function show(){
  window.dispatchEvent(new Event('game-panel'))
  if(!dialog.current?.open)dialog.current?.showModal()
  notifyPortrait()
 }
 useEffect(()=>{if(location.hash==='#library')show()},[])
 useEffect(()=>{notifyPortrait()},[tab])
 const fixed=!!def.setId||!!def.fixedRarity
 function chooseAffix(index:number,id:string){
  const field=def.setId?'enchantments':'properties'
  const rows=[...(item[field]??[])]
  const previous=rows[index], spec=properties[id]
  if(!previous||!spec||(!def.setId&&!eligible(def,item.rarity,id)))return
  if(!def.setId&&rows.some((row,slot)=>slot!==index&&row.id===id))return
  rows[index]={id,value:previous.standout?spec.standout[0]:spec.min,standout:previous.standout}
  setItem({...item,[field]:rows})
 }
 const trait=traits[recipe.trait]
 const preview=<section className="lab-inspection">
  <div className="lab-scroll" key={item.id}><ItemStats preview={item} index={-1} icon={icon(itemArt(item))} compare={false}/></div>
  {(tab==='Item Generator'||tab==='Set Library')&&(item[def.setId?'enchantments':'properties']??[]).map((row,i,rows)=><label key={i}>Affix {i+1}<select aria-label={'Affix '+(i+1)} value={row.id} onChange={e=>chooseAffix(i,e.target.value)}>{(def.setId?enchantPool(def):Object.keys(properties).filter(id=>eligible(def,item.rarity,id)&&!rows.some((other,index)=>index!==i&&other.id===id))).map(id=><option key={id} value={id}>{properties[id].name}</option>)}</select></label>)}
  <div className="lab-actions">
   {def.slot==='Ring'&&<select aria-label="Ring destination" value={ring} onChange={e=>selectRing(e.target.value)}>
    <option value="">Auto</option>{slots.map((s,i)=>s.startsWith('Ring ')&&<option key={s} value={bagSize+i}>{s}</option>)}
   </select>}
   <button onClick={()=>give(false)}>Add to inventory</button>
   <button className="primary" onClick={()=>give(true)}>Equip directly</button>
  </div>
 </section>
 const itemPicker=<label>Equipment<select value={recipe.key} onChange={e=>select(e.target.value)}>
  {Object.entries(catalog).filter(([,d])=>tab!=='Trait Lab'||!d.setId&&!d.fixedRarity).map(([k,d])=><option key={k} value={k}>{d.name}</option>)}
 </select></label>
 return <>
  <button className="lab-launch" onClick={show}>Equipment Lab <span>Isolated</span></button>
  <dialog className="equipment-lab" ref={dialog} aria-label="Equipment Lab" onKeyDown={e=>e.stopPropagation()} onClose={notifyPortrait}>
   <header className="lab-top"><div><strong>Equipment Lab</strong><span>Isolated save</span></div>
    <div>Lv. {inv.level}　 Backpack {used}/{bagSize}<button aria-label="Close lab" onClick={()=>dialog.current?.close()}>×</button></div>
   </header>
   <nav aria-label="Developer tools">{tabs.map(t=><button key={t} aria-pressed={t===tab} onClick={()=>visit(t)}>{t}</button>)}</nav>
   <div className="lab-body">
    {tab==='Item Library'&&<>
     <section className="lab-browser">
      <input type="search" aria-label="Search equipment" placeholder="Search by item, set, slot or ID" value={query} onChange={e=>narrow(e.target.value,kind,slot,tier)}/>
      <div className="lab-line">
       <select aria-label="Category" value={kind} onChange={e=>narrow(query,e.target.value,slot,tier)}><option value="">All categories</option>{distinct(Object.values(catalog).map(category))}</select>
       <select aria-label="Slot" value={slot} onChange={e=>narrow(query,kind,e.target.value,tier)}><option value="">All slots</option>{distinct(Object.values(catalog).map(d=>d.slot))}</select>
       <select aria-label="Rarity" value={tier} onChange={e=>narrow(query,kind,slot,e.target.value)}><option value="">All rarities</option>{[...tiers,'SET'].map(k=><option key={k}>{k}</option>)}</select>
      </div>
      <div className="lab-count">{entries.length} definitions<button onClick={()=>{narrow('','','','')}}>Clear filters</button></div>
      <div className="lab-scroll">
       {!entries.length&&<p>No matching equipment.</p>}
       {[...groups].map(([name,rows])=><section key={name}><h3>{name}</h3>
        {rows.map(([k,d])=><button className="lab-row" key={k} aria-pressed={k===recipe.key} onClick={()=>select(k)}>
         {icon(k)&&<img src={icon(k)} alt=""/>}<span>{d.name}</span><small>{d.slot}</small>
        </button>)}
       </section>)}
      </div>
     </section>
     {!!entries.length&&preview}
    </>}
    {(tab==='Item Generator'||tab==='Trait Lab')&&<>
     <section className="lab-scroll lab-form">
      <h3>{tab==='Trait Lab'?'Legendary trait testing':'Equipment definition'}</h3>
      {itemPicker}
      {fixed?<p>Set pieces retain their fixed bonuses and roll two enchantments.</p>:<>
       {tab==='Item Generator'&&<>
        <label>Item rarity<select value={recipe.rarity} onChange={e=>change({rarity:e.target.value as Rarity})}>{tiers.map(k=><option key={k}>{k}</option>)}</select></label>
        <div className="lab-line">
         <label>Material<select value={recipe.material} onChange={e=>{
          const material=e.target.value as Material
          change({material,grade:materials[material].grades.at(-1)!})
         }}>{Object.keys(materials).map(m=><option key={m}>{m}</option>)}</select></label>
         <label>Grade<select value={recipe.grade} onChange={e=>change({grade:e.target.value as Grade})}>
          {materials[recipe.material].grades.map(k=><option key={k}>{k}</option>)}
         </select></label>
        </div>
       </>}
       {recipe.rarity==='LEGENDARY'&&<>
        <label>Trait<select value={recipe.trait} onChange={e=>change({trait:e.target.value,state:'ACTIVE'})}>
         <option value="random">Random · standard odds</option><option value="">No trait</option>
         {pool(recipe.key).map(id=><option key={id} value={id}>{traits[id].tier} · {traits[id].name}</option>)}
        </select></label>
        {trait&&<p>{trait.description}</p>}
        {trait?.tier==='Legendary'&&<>
         <label>Trait state<select value={recipe.state} onChange={e=>change({state:e.target.value as Trait['state']})}>
          <option>ACTIVE</option><option>SEALED</option><option>AWAKENED</option>
         </select></label>
         <small>Awakening · {requirement(recipe.trait).join(' × ')}</small>
        </>}
       </>}
       <button onClick={()=>change({})}>Roll new preview</button>
       <small>Adding or equipping uses the displayed roll. A new preview follows each successful action.</small>
      </>}
     </section>
     {preview}
    </>}
    {tab==='Set Library'&&<>
     <section className="lab-scroll lab-form">
      <h3>Load a test build</h3>
      <div className="lab-line">{Object.entries(builds).map(([name,parts])=><button key={name} onClick={()=>apply(()=>sample(parts),name+' loaded.')}>{name}</button>)}</div>
      <label>Set<select value={setId} onChange={e=>{
       const s=sets.find(v=>v.id===+e.target.value)!
       chooseSet(s.id);count(s.pieces.length);select(s.pieces[0].id)
      }}>{sets.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <div className="lab-line">
       <label>Pieces<select value={pieces} onChange={e=>count(+e.target.value)}>{selected.pieces.map((p,i)=><option key={p.id}>{i+1}</option>)}</select></label>
       <button className="primary" onClick={()=>apply(()=>sample([setId],pieces),pieces+' pieces loaded.')}>Load set</button>
      </div>
      <small>Builds and Load set replace the lab inventory at level 40. Choose a piece below to add it individually.</small>
      {selected.pieces.map((p,i)=><button className="lab-row" key={p.id} aria-pressed={recipe.key===p.id} onClick={()=>select(p.id)}>
       <img src={icon(p.id)} alt=""/><span>{p.name}</span><small>{i<pieces?'Included':'—'}</small>
      </button>)}
     </section>
     {preview}
    </>}
    {tab==='Character Preview'&&<>
     <section className="lab-scroll lab-form">
      <div className="lab-stage"><canvas className="lab-portrait" width="100" height="100" aria-label="Equipped character preview" style={{transform:reverse?'scaleX(-1)':undefined}}/></div>
      <button onClick={()=>turn(!reverse)}>Turn character</button>
      <h3>Combat probes</h3>
      <div className="lab-line">{['restore','activate','lethal','low'].map(k=><button key={k} onClick={()=>{
       window.dispatchEvent(new CustomEvent('equipment-probe',{detail:k}))
       dialog.current?.close()
      }}>{k}</button>)}</div>
      <small>Activate tests the equipped resonance. Lethal and low simulate damage thresholds.</small>
     </section>
     <section className="lab-scroll lab-form">
      <form className="lab-line" onSubmit={e=>{e.preventDefault();apply(v=>level(v,+String(new FormData(e.currentTarget).get('level'))),'Level updated.')}}>
       <label>Character level<input key={inv.level} type="number" min={1} max={40} name="level" required defaultValue={inv.level}/></label>
       <button>Set level</button>
      </form>
      <label>Inventory position<select value={target} onChange={e=>selectTarget(+e.target.value)}>
       {inv.positions.map((_,i)=>{
        const it=instance(inv,i)
        return <option key={i} value={i}>{i<bagSize?'Bag '+(i+1):slots[i-bagSize]} · {it?catalog[it.definition].name:'Empty'}</option>
       })}
      </select></label>
      {current?.durability!=null&&<form className="lab-line" onSubmit={e=>{
       e.preventDefault()
       const n=+String(new FormData(e.currentTarget).get('life'))
       apply(v=>({...v,items:v.items.map(it=>it.id===current.id?{...it,durability:n}:it)}),'Durability updated.')
      }}>
       <label>Durability / {current.maxDurability}<input key={current.id} name="life" type="number" min={0} max={current.maxDurability!} step="any" required defaultValue={current.durability}/></label>
       <button>Set durability</button>
      </form>}
      <h3>Equipped effects</h3><Worn inv={inv}/>
     </section>
    </>}
   </div>
   <footer><output data-error={error}>{message||'Changes stay in the lab inventory.'}</output></footer>
  </dialog>
 </>
}
