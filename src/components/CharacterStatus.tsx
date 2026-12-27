import {derivePlayer,resourceLevelBonus} from '../pixi/playerResources'
import {requiredExp,validExp} from '../pixi/progression'
import {resourceText,resourceRatio,resourceFontScale} from './resourceDisplay'
import {effectiveAttributes} from '../pixi/equipmentData'
import {Worn} from './Relics'
import {useEffect,useState} from 'react'
import {Glyph,MeterView} from './Glyph'
import {elements,spells} from '../pixi/elements'
import {profiles} from '../pixi/arsenal'
import { describe } from '../pixi/itemDetails'
import { instance,mainSlot,offSlot,bonuses, equipment, weights } from '../pixi/inventory'
import { useStoreData } from '../stores/storeData'
import { clamp,withProfile, equippedPower } from '../pixi/rules'
import plate from '../assets/inventory/status-extended.png'
import hp from '../assets/status/health-fill.png'
import mp from '../assets/status/mana-fill.png'
import track from '../assets/status/bar-track.png'

export default function CharacterStatus({ close }: { close: () => void }) {
  const original = useStoreData(s => s.training.player)
  const { health, mana } = useStoreData(s => s.vitals)
  const speeds = useStoreData(s => s.gameplay)
  const inv=useStoreData(s=>s.inventory)
  const bonus=bonuses(inv)
  const player=effectiveAttributes(original,bonus.mods)
  const kit=equipment(inv)
  const num = (n: number) => +n.toFixed(2)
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
    'HP Regen':num(stats.hpRegenPerSecond*(live?.hpRate??1)*(active('burn')?.5:1)),
    'MP Regen':num(stats.manaRegenPerSecond*(live?.mpRate??1)),
    'Stamina Regen':regen,'Max Carry Weight':load.capacity+' ('+load.total+' carried)',
    'Walk Speed':num(speeds.walk*speed),'Run Speed':num(speeds.run*speed),
    'Dodge Duration':stats.dodgeInvulnerabilityMs/1000+' s','Affinity':profile.affinity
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
        <span key={i} style={{top:(217+i*21)/5.04+'cqw',right:'57.5cqw'}}>{v}</span>)}
      <section className="stat-book">
        <nav>{['Overview','Combat','Resistance','Active Effects','Equipment'].map(v=>
          <button key={v} aria-pressed={tab===v} onClick={()=>setTab(v)}>{v}</button>)}</nav>
        {tab==='Overview'&&Object.entries(overview).map(([name,v])=><div className="overview-stat" key={name}>{name}<b>{v}</b></div>)}
        {tab==='Equipment'&&<>
          <dl className="equipped-details">
            <dt>Main hand</dt>
            <dd>{kit.enabled?describe(kit.main,player,speeds,kit,instance(inv,mainSlot)):'Weapon unavailable'}</dd>
            {kit.off!=='none'&&<>
              <dt>Off-hand</dt>
              <dd>{describe(kit.off,player,speeds,kit,instance(inv,offSlot))}</dd>
            </>}
          </dl>
          <Worn inv={inv}/>
        </>}
        {tab==='Combat'&&<>
          <div>Attack speed multiplier<b>{num((live?.attack??1)*(active('trembling')?.75:1))}×</b></div>
          <div>Accuracy<b>{stats.rangedAccuracy-(active('blind')?40:0)}%</b></div>
          {(['physical',...elements] as const).map(k=><div key={k}><Glyph id={k}/> {k}<b>{num((stats.extra[k]??0)+((spells[kit.main]??'physical')===k?base:0))}</b></div>)}
          <div>Melee / ranged / spell bonus<b>{num(stats.meleeDamageBonus)} / {num(stats.rangedDamageBonus)} / {num(stats.magicalDamageBonus)}</b></div>
        </>}
        {tab==='Resistance'&&<>
          <div>Armor<b>{num(live?.armor??stats.physicalDefense)}</b></div>
          {elements.map(k=><div key={k}><Glyph id={k}/> {k}<b>{clamp((live?.res??stats.res)[k]-(k==='electric'&&active('wet')?20:0),-50,80)}%</b></div>)}
        </>}
        {tab==='Active Effects'&&(meters.length?meters.map(m=><MeterView key={m.key} meter={m}/>):'No active effects')}
      </section>
      {[num(stats.criticalChance)+'%',stats.criticalDamage+'%',equippedPower(kit,player)+(bonus.mods.knockback??0),stats.knockbackResistance].map((v,i)=>
        <span key={i} style={{top:'68.5cqw',left:(23+i*120)/5.04+'cqw',color:'#81e0c2'}}>{v}</span>)}
    </section>
  </div>
}
