import {useEffect,useState} from 'react'
import {traits,sets,powers} from '../pixi/content'
import {requirement,active} from '../pixi/legend'
import {bonuses,type Inventory,type ItemInstance} from '../pixi/inventory'
import {broken} from '../pixi/equipmentData'
const images=import.meta.glob<string>('../assets/sets/emblem*.png',{query:'?url',eager:true,import:'default'})
const emblem=(n:number)=>images['../assets/sets/emblem'+n+'.png']

function Resonance({id,count,inv}:{id:number,count:number,inv:Inventory}){
 const power=powers[id-1],total=sets[id-1].pieces.length
 if(!power)return null
 if(count<total&&!inv.discovered?.includes(id))return count===total-1?<h4>Hidden Resonance · ???</h4>:null
 return <div className="power-info"><h4>{power.name} · {count===total?'Active':'Inactive'}</h4>
 {power.passive?'Passive':'V'} · {power.cd}s · {power.description}</div>
}
export function Relics({item,inv}:{item:ItemInstance,inv:Inventory}){
 if(item.trait){
  const t=item.trait,s=traits[t.id],[event,goal]=requirement(t.id)
  return <div className="trait-info"><h4>{s.tier} Trait · {t.state}</h4>
    <strong>{s.name}</strong> {s.description}
    {broken(item)&&<div>Disabled while broken</div>}
    {t.state!=='ACTIVE'&&<div>Awakening · {({slime:'Slime kills',orc:'Orc kills',behind:'Hits from behind',distance:'Hits from 120+ px',perfect:'Perfect blocks',dodge:'Dodges',elemental:'Elemental damage',combo:'Final combo hits',hit:'Successful hits',cast:'Casts',block:'Blocks'})[event]} · {Math.floor(t.progress)} / {goal}
      <progress value={t.progress} max={goal}/></div>}
  </div>
 }
 if(!item.set)return null
 const id=Number(item.set.id),s=sets[id-1],list=bonuses(inv).pieces[id]??[]
 return <div className="set-info">
  <h4><img src={emblem(id)} width="28" alt=""/> {s.name} · {list.length}/{s.pieces.length}</h4>
  <div className="pieces">{s.pieces.map(p=><span key={p.id} data-on={list.includes(p.id)}>{list.includes(p.id)?'◆':'◇'} {p.name}</span>)}</div>
  {Object.entries(s.thresholds).map(([k,v])=><div data-on={list.length>=+k} key={k}>{k} · {v}</div>)}
  <small>Self-repair · 1 durability every 30s equipped</small>
  <Resonance id={id} inv={inv} count={list.length}/>
 </div>
}
export function Worn({inv}:{inv:Inventory}){
 const {pieces,worn}=bonuses(inv)
 return <section className="worn">
  {worn.map(item=>{const id=active(item);return id&&<div key={item.id}>{traits[id].name} · {item.trait!.state}</div>})}
  {sets.filter(s=>pieces[s.id]?.length).map(s=>{
   const n=pieces[s.id]?.length??0
   return <section key={s.id}><strong>{s.name} · {n}/{s.pieces.length}</strong>
    {Object.entries(s.thresholds).map(([k,v])=>n>=+k&&<div key={k}>{k} · {v}</div>)}
    <Resonance inv={inv} id={s.id} count={n}/>
   </section>
  })}
  {!Object.keys(pieces).length&&'No Set Equipment'}
 </section>
}
export function PowerHUD(){
 const [state,set]=useState({id:0,seconds:0,active:false})
 useEffect(()=>{
  function update(e:Event){
   const v=(e as CustomEvent<typeof state>).detail
   set(p=>p.id===v.id&&p.seconds===v.seconds&&p.active===v.active?p:v)
  }
  window.addEventListener('resonance',update)
  return ()=>window.removeEventListener('resonance',update)
 },[])
 const power=powers[state.id-1]
 return power&&<aside className="power-hud" title={power.description}><img width="32" src={emblem(state.id)} alt=""/>
 <div>{power.name}<br/>{power.passive?'Passive':'[V]'} · {state.active?'Active · ':''}{state.seconds?state.seconds+'s':'Ready'}</div></aside>
}
