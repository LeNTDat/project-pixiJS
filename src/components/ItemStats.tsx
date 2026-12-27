import {Relics} from './Relics'
import {cost} from '../pixi/stamina'
import {attacksPerSecond} from '../pixi/itemDetails'
import {profiles,guards,type Weapon} from '../pixi/arsenal'
import {baseKey,catalog,instance,comparisonSlots,slots,bagSize,type ItemInstance} from '../pixi/inventory'
import {totals,properties,broken,qualityOf,scaleBase,category} from '../pixi/equipmentData'
import {useStoreData} from '../stores/storeData'
import {attributeRequirements} from '../pixi/itemRequirements'
import atlas from '../assets/status/gear-stats.png'

const icons=['Weight','Projectile Speed','Knockback','Critical Rate','Critical Damage','Reload Duration']
const fmt=(v:number)=>+v.toFixed(2)
const signed=(v:number)=>(v>0?'+':'')+fmt(v)

export function ItemStats({index,compare,icon,preview}:{index:number,compare:boolean,icon:string,preview?:ItemInstance}){
  const inv=useStoreData(s=>s.inventory)
  const g=useStoreData(s=>s.gameplay)
  const natural=useStoreData(s=>s.training.player)
  const item=preview??instance(inv,index)!,d=catalog[item.definition],q=qualityOf(item)
  function rows(it:ItemInstance){
    const k=baseKey(it.definition),def=catalog[it.definition]
    const result:Record<string,number>={Weight:def.weight*(it.trait?.id==='CT05'&&!broken(it)?.75:1)}
    if(def.armor)result.Armor=scaleBase(it,def.armor)
    for(const [key,n] of Object.entries(def.resistances??{}))result[key+' RES %']=n
    if(k in guards){
      const o=guards[k as keyof typeof guards]
      Object.assign(result,{'Physical guard %':Math.min(95,scaleBase(it,100*o.physical)),
        'Elemental guard %':Math.min(95,scaleBase(it,100*o.elemental)),
        'Guard arc °':k==='shield'?g.shieldArc:o.arc,'Guard speed %':Math.min(100,g.block*o.move/.7*100),
        'Knockback RES':o.resist,'Spell bonus':o.magic,'Max MP':o.mana,'Perfect Block (s)':g.timedBlockMs/1000})
    }
    if(k in profiles){
      const key=k as Weapon,w=profiles[key]
      Object.assign(result,{Damage:scaleBase(it,w.base),'Attack Speed (hits/s)':attacksPerSecond(key,g),
        Range:w.reach,'Stamina Cost':cost(key,g),'MP cost':w.cost,Knockback:w.push,'Projectile Speed':w.speed})
      if(key==='crossbow')result['Reload Duration']=g.crossbow_reload/1000
    }
    if(def.criticalChance!=null)result['Critical Rate']=def.criticalChance
    if(def.criticalDamage!=null)result['Critical Damage']=def.criticalDamage
    return Object.fromEntries(Object.entries(result).filter(([k,v])=>v||k.startsWith('Critical')))
  }
  const rolls=(it:ItemInstance)=>Object.fromEntries(it.properties.map(p=>[p.id,p.value]))
  const peers=(compare?comparisonSlots(inv,index):[]).map(slot=>{
    const it=instance(inv,slot)
    return {slot,it,base:it?rows(it):{},bonus:it?totals(it):{},total:it?totals(it):{}}
  })
  function section(kind:'base'|'bonus'|'total',values:Record<string,number>){
    const keys=new Set(Object.keys(values))
    if(kind!=='bonus'||!item.set)for(const p of peers)for(const key of Object.keys(p[kind]))keys.add(key)
    if(!keys.size)return null
    function line(key:string){
      const stat=kind!=='base'?properties[key]:undefined
      const v=values[key],star=stat&&item.properties.some(p=>p.id===key&&p.standout)
      const iconIndex=icons.indexOf(key)
      const unit=stat?.kind==='percent'||key.startsWith('Critical')?'%':key==='Reload Duration'?'s':''
      return <div key={key} className={'stat-line'+(star?' standout':'')} title={stat?.name??key}>
        {iconIndex>=0?<span role="img" aria-label={key} style={{backgroundImage:'url('+atlas+')',backgroundPositionX:-iconIndex*16}}/>:
          <span>{star?'★ ':''}{stat?.name??key}</span>}
        <b>{v===undefined?'—':(stat?signed(v):fmt(v))+unit}
        {!(kind==='bonus'&&item.set)&&peers.map(({slot,it,[kind]:stats})=>{
          if(!it||(!(key in stats)&&v===undefined))return null
          const delta=fmt((kind==='bonus'?totals(item)[key]??0:v??0)-(stats[key]??0))
          const good=/weight|cost|reload duration/i.test(key)?delta<0:delta>0
          return <em key={slot} style={{color:!delta?'#a2acbf':good?'#81e0c2':'#ff907d'}}> {peers.length>1?slots[slot-bagSize]+' ':''}{signed(delta)}</em>
        })}</b></div>
    }
    return <>{kind!=='total'&&<h4>{kind==='base'?'Base statistics':'Additional properties'}</h4>}
      {[...keys].filter(k=>!icons.includes(k)).map(line)}
      {kind==='base'&&<div className="gear-icons">{icons.filter(k=>keys.has(k)).map(line)}</div>}</>
  }
  const inscription=item.special?.inscription??q.inscription
  return <div className="gear-info">
    <header style={{background:q.tint,borderColor:q.color||'#a57347'}}>
      <img width="46" src={icon} alt=""/>
      <strong style={{color:q.color}}>{d.name}</strong>
      <div>{item.rarity} · {item.material} · Grade {item.grade}</div>
    </header>
    <div>{category(d)} · {d.slot==='Main hand'?(d.twoHanded?'Two-handed':'One-handed'):d.slot} {d.quiverFor&&' · '+profiles[d.quiverFor].name}</div>
    <h4>Requirements</h4>
    <div className="gear-requirements"><span style={{color:item.requiredLevel>inv.level?'#ff6868':undefined}}>Requires Lv. {item.requiredLevel}</span>
      {attributeRequirements(baseKey(item.definition),item.material).map(([key,value])=><span key={key} style={{color:natural[key]<value?'#ff6868':undefined}}>{key} {value}</span>)}
    </div>
    <div className="stat-line">
      <span style={{color:broken(item)?'#ff6868':undefined}}>{broken(item)&&'Broken · '}Durability {item.unbreakable?'—':item.durability+'/'+item.maxDurability}</span></div>
    <small>{!preview&&(compare?peers.map(p=>slots[p.slot-bagSize]+' · '+(p.it?catalog[p.it.definition].name:'Empty')).join(' / ')||'No compatible slot':'Hold Alt to compare')}</small>
    {section('base',rows(item))}
    {section('bonus',rolls(item))}
    {item.enchantments&&<div style={{color:'#d4b2ff'}}><h4 style={{color:'inherit'}}>Enchanted Properties</h4>
     {item.enchantments.map(({id,value},i)=><div className="stat-line" key={i}><span>{properties[id].name}</span><b>+{value}{properties[id].kind==='percent'?'%':''}</b></div>)}
    </div>}
    {compare&&item.set&&<><h4>Combined property comparison</h4>{section('total',totals(item))}</>}
    <Relics item={item} inv={inv}/>
    {(inscription||!!item.special?.effects?.length)&&<><h4>{item.set?'Creator Information':'Special'}</h4><i>{inscription}</i>{item.special?.effects?.map(v=><div key={v}>{v}</div>)}</>}
  </div>
}
