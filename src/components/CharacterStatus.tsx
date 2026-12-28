import {derivePlayer,resourceLevelBonus} from '../pixi/playerResources'
import {requiredExp,validExp} from '../pixi/progression'
import {resourceText,resourceRatio,resourceFontScale} from './resourceDisplay'
import {itemArt} from '../pixi/armor'
import {active as trait} from '../pixi/legend'
import {properties,scaleBase,effectiveAttributes} from '../pixi/equipmentData'
import {Worn} from './Relics'
import {useEffect,useState} from 'react'
import {Glyph,MeterView} from './Glyph'
import {elements,spells} from '../pixi/elements'
import {profiles,guards,weighted} from '../pixi/arsenal'
import { attacksPerSecond } from '../pixi/itemDetails'
import { definition,instance,mainSlot,offSlot,bonuses, equipment, weights } from '../pixi/inventory'
import { useStoreData } from '../stores/storeData'
import { clamp,withProfile, equippedPower } from '../pixi/rules'
import plate from '../assets/inventory/status-extended.png'
import hp from '../assets/status/health-fill.png'
import mp from '../assets/status/mana-fill.png'
import track from '../assets/status/bar-track.png'

const icons=import.meta.glob<string>('../assets/inventory/item-*.png',{eager:true,import:'default',query:'?url'})
const num=(n:number)=>Math.round(n)
const pct=(n:number)=>n&&Math.abs(n)<1?num(100*n)+' bp':num(n)+'%'
const rate=(n:number)=>n&&Math.abs(n)<1?num(n*60)+'/min':num(n)+'/s'
const amount=(n:number)=>n&&Math.abs(n)<1?num(1000*n)+' mHP':num(n)
const weightText=(n:number)=>Number.isInteger(n)?n+' WT':num(n*1000)+' mWT'
export default function CharacterStatus({ close }: { close: () => void }) {
  const original = useStoreData(s => s.training.player)
  const { health, mana } = useStoreData(s => s.vitals)
  const speeds = useStoreData(s => s.gameplay)
  const inv=useStoreData(s=>s.inventory)
  const bonus=bonuses(inv)
  const player=effectiveAttributes(original,bonus.mods)
  const kit=equipment(inv)
  const [tab,setTab]=useState('Overview')
  const meters=useStoreData(s=>s.meters.player)
  const profile=useStoreData(s=>s.training.profiles.player)
  const stats=withProfile(derivePlayer(original,inv.level,bonus),profile,bonus.resistances,bonus.mods)
  const [live,setLive]=useState<{armor:number,res:typeof stats.res,move:number,attack:number,mpRate:number,hpRate:number}>()
  useEffect(()=>{
    const update=(e:Event)=>setLive((e as CustomEvent).detail)
    window.addEventListener('resonance',update)
    return ()=>window.removeEventListener('resonance',update)
  },[])
  const load=weights(inv,stats)
  const active=(key:string)=>meters.some(m=>m.key===key&&m.left)
  const weapon=profiles[kit.main]
  const base=!kit.enabled?0:weapon.base*(bonus.mods.baseScale??1)+(weapon.cost?stats.magicalDamageBonus:weapon.speed?stats.rangedDamageBonus:stats.meleeDamageBonus)
  const speed=['bind','paralyze','frozen','overbalance'].some(active)?0:stats.movementMultiplier*(live?.move??1)*(active('slow')?.7:1)
  const energy=useStoreData(s=>s.energy)
  const regen=useStoreData(s=>s.regen)
  const required=requiredExp(inv.level),exp=validExp(inv.level,inv.exp)
  const notice=useStoreData(s=>s.progressionNotice)
  const overview={
    EXP:<span className="exp-placeholder">{required?<><progress value={exp} max={required}/>{exp} / {required}</>:'MAX'}</span>,
    ...(notice?{'Last reward':notice.levels?'Level Up · Lv. '+notice.level:'+'+notice.xp+' EXP'}:{}),
    ...(bonus.seal?.kind==='Recovery'?{'Seal aura':'Mana and Stamina recovery +10%'}:{}),
    'HP Regen':rate(stats.hpRegenPerSecond*(live?.hpRate??1)*(active('burn')?.5:1)),
    'MP Regen':rate(stats.manaRegenPerSecond*(live?.mpRate??1)),
    'Stamina Regen':rate(regen),'Max Carry Weight':weightText(load.capacity)+' ('+weightText(load.total)+' carried)',
    'Walk Speed':num(speeds.walk*speed),'Run Speed':num(speeds.run*speed),
    'Dodge Duration':Math.round(stats.dodgeInvulnerabilityMs)+' ms','Affinity':profile.affinity
  }
  const tempo=(live?.attack??1)*(active('trembling')?.75:1)
  function hand(slot:number){
    const item=instance(inv,slot),def=definition(inv,slot)
    if(!item||!def)return <div>Empty</div>
    const main=slot===mainSlot
    const rows:Record<string,string|number>={}
    const weight=def.weight*(trait(item)==='CT05'?.75:1)
    rows.Weight=weightText(weight)
    if(main&&kit.enabled){
      rows.Type=weapon.name
      rows['Base damage']=num(scaleBase(item,weapon.base))
      rows['Attribute bonus']=num(weighted(kit.main,player))
      weapon.scaling.forEach((v,i)=>{if(v)rows[['STR','DEX','AGI','INT'][i]+' scaling']=pct(v*100)})
      rows.Range=weapon.reach
      rows['Mean hit interval']=num(1000/(attacksPerSecond(kit.main,speeds)*tempo))+' ms'
      rows['Critical rate']=pct(weapon.criticalChance)
      rows['Critical damage']=pct(weapon.criticalDamage)
      rows.Knockback=num(equippedPower(kit,player))
    }else if(!main&&kit.off!=='none'){
      const guard=guards[kit.off]
      rows.Type=guard.name
      rows['Physical guard']=pct(Math.min(95,scaleBase(item,guard.physical*100)))
      rows['Elemental guard']=pct(Math.min(95,scaleBase(item,guard.elemental*100)))
      rows['Guard arc']=(kit.off==='shield'?speeds.shieldArc:guard.arc)+'°'
      rows['Perfect block']=num(speeds.timedBlockMs)+' ms'
      if(guard.magic)rows.Magic=guard.magic
      if(guard.mana)rows.Mana=guard.mana
      if(guard.resist)rows['Knockback RES']=guard.resist
    }else rows.Status='Unavailable'
    return <section className="status-hand">
      <strong><img alt="" src={icons['../assets/inventory/item-'+itemArt(item)+'.png']}/> {def.name}</strong>
      {Object.entries(rows).map(([label,v])=><div key={label}>{label}<b>{v}</b></div>)}
      {[...item.properties,...item.enchantments??[]].map(({id,value},i)=>
        <div key={i}>{properties[id].name}<b>{properties[id].kind==='percent'?pct(value):num(value)}</b></div>)}
    </section>
  }
  const bars = [[health, stats.maxHealth, hp], [mana, stats.maxMana, mp], [energy, speeds.stMax+(bonus.mods.stamina??0)+resourceLevelBonus(inv.level), hp]] as const
  return <div className="status-overlay" onContextMenu={e => e.preventDefault()}>
    <section role="dialog" aria-label="Character status" className="status-panel">
      <img src={plate} alt="Character status" />
      <canvas width="100" height="100" aria-label="Equipped character" />
      <button aria-label="Close character status" onClick={close} />
      <span style={{top:'13.7cqw',right:'57.5cqw',color:'#f6c475'}}>{inv.level}</span>
      {['CRITICAL RATE','CRITICAL DAMAGE','KNOCKBACK','KNOCKBACK RES'].map((name,i)=>
        <span key={name} className="stat-caption" style={{left:(20+i*120)/5.04+'cqw'}}>{name}</span>)}
      <span className="stamina-caption">STAMINA</span>
      {bars.map(([current,max,fill],i) => <div key={i}>
        <span style={{top:(88+i*28)/5.04+'cqw',right:'57.3cqw',fontSize:1.94*resourceFontScale(max,11,'/')+'cqw'}}>{resourceText(current,max,'/')}</span>
        <img alt="" src={track} style={{left:'17.66%',top:(99+i*28)/3.76+'%',width:'25%'}} />
        {fill && <img alt="" src={fill} style={{left:'18.06%',top:(101+i*28)/3.76+'%',width:122/5.04+'%',
          filter:i===2?'hue-rotate(130deg) brightness(1.45)':undefined,clipPath:'inset(0 '+(100-resourceRatio(current,max)*100)+'% 0 0)'}} />}
      </div>)}
      {[player.CON,player.STR,player.AGI,player.DEX,player.INT].map((v,i) =>
        <span key={i} style={{top:(217+i*21)/5.04+'cqw',right:'57.5cqw'}}>{num(v)}</span>)}
      <section className="stat-book">
        <nav>{['Overview','Combat','Resistance','Active Effects','Equipment'].map(v=>
          <button key={v} aria-pressed={tab===v} onClick={()=>setTab(v)}>{v}</button>)}</nav>
        {tab==='Overview'&&Object.entries(overview).map(([name,v])=><div className="overview-stat" key={name}>{name}<b>{v}</b></div>)}
        {tab==='Equipment'&&<>
          <dl className="equipped-details">
            <dt>Main hand</dt>
            <dd>{hand(mainSlot)}</dd>
            <dt>Off-hand</dt>
            <dd>{hand(offSlot)}</dd>
          </dl>
          <Worn inv={inv}/>
        </>}
        {tab==='Combat'&&<>
          <div>Attack speed<b>{pct(100*tempo)}</b></div>
          <div>Accuracy<b>{Math.round(stats.rangedAccuracy-(active('blind')?40:0))}%</b></div>
          {(['physical',...elements] as const).map(k=><div key={k}><Glyph id={k}/> {k}<b>{amount((stats.extra[k]??0)+((spells[kit.main]??'physical')===k?base:0))}</b></div>)}
          <div>Melee / ranged / spell bonus<b>{amount(stats.meleeDamageBonus)} / {amount(stats.rangedDamageBonus)} / {amount(stats.magicalDamageBonus)}</b></div>
        </>}
        {tab==='Resistance'&&<>
          <div>Armor<b>{num(live?.armor??stats.physicalDefense)}</b></div>
          {elements.map(k=><div key={k}><Glyph id={k}/> {k}<b>{pct(clamp((live?.res??stats.res)[k]-(k==='electric'&&active('wet')?20:0),-50,80))}</b></div>)}
        </>}
        {tab==='Active Effects'&&(meters.length?meters.map(m=><MeterView key={m.key} meter={m}/>):'No active effects')}
      </section>
      {[pct(stats.criticalChance),Math.round(stats.criticalDamage)+'%',num(equippedPower(kit,player)+(bonus.mods.knockback??0)),num(stats.knockbackResistance)].map((v,i)=>
        <span key={i} style={{top:'68.5cqw',left:(23+i*120)/5.04+'cqw',color:'#81e0c2'}}>{v}</span>)}
    </section>
  </div>
}
