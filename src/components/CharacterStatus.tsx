import { describe } from '../pixi/itemDetails'
import { bonuses, equipment, weights } from '../pixi/inventory'
import { useStoreData } from '../stores/storeData'
import { derive, equippedPower } from '../pixi/rules'
import plate from '../assets/inventory/status-extended.png'
import hp from '../assets/status/health-fill.png'
import mp from '../assets/status/mana-fill.png'
import track from '../assets/status/bar-track.png'

export default function CharacterStatus({ close }: { close: () => void }) {
  const player = useStoreData(s => s.training.player)
  const { health, mana } = useStoreData(s => s.vitals)
  const speeds = useStoreData(s => s.gameplay)
  const inv=useStoreData(s=>s.inventory)
  const stats = derive(player,undefined,bonuses(inv))
  const kit=equipment(inv)
  const load=weights(inv,stats)
  const num = (n: number) => +n.toFixed(2)
  const rows = [
    stats.physicalDefense, stats.magicalDefense, '+' + num(stats.meleeDamageBonus),
    '+' + num(stats.rangedDamageBonus), '+' + num(stats.magicalDamageBonus),
    stats.rangedAccuracy + '%', stats.dodgeInvulnerabilityMs + 'MS', load.total+' / '+load.capacity,
    num(speeds.walk * stats.movementMultiplier) + 'PX/S', num(speeds.run * stats.movementMultiplier) + 'PX/S',
  ]
  const bars = [[health, stats.maxHealth, hp], [mana, stats.maxMana, mp], [0, 100, '']] as const
  return <div className="status-overlay" onContextMenu={e => e.preventDefault()}>
    <section role="dialog" aria-label="Character status" className="status-panel">
      <img src={plate} alt="Character status" />
      <canvas width="100" height="100" aria-label="Equipped character" />
      <button aria-label="Close character status" onClick={close} />
      <span style={{top:'13.7cqw',right:'57.5cqw',color:'#f6c475'}}>1</span>
      {bars.map(([current,max,fill],i) => <div key={i}>
        <span style={{top:(88+i*28)/5.04+'cqw',right:'57.3cqw'}}>{current}/{max}</span>
        <img alt="" src={track} style={{left:'17.66%',top:(99+i*28)/3.76+'%',width:'25%'}} />
        {fill && <img alt="" src={fill} style={{left:'18.06%',top:(101+i*28)/3.76+'%',width:122/5.04+'%',
          clipPath:'inset(0 '+(100-current/max*100)+'% 0 0)'}} />}
      </div>)}
      {[player.CON,player.STR,player.AGI,player.DEX,player.INT].map((v,i) =>
        <span key={i} style={{top:(217+i*21)/5.04+'cqw',right:'57.5cqw'}}>{v}</span>)}
      {rows.map((v,i) => <span key={i} style={{top:(89+i*23)/5.04+'cqw',right:'5.16%',color:'#81e0c2'}}>{v}</span>)}
      {[num(stats.criticalChance)+'%',stats.criticalDamage+'%',equippedPower(kit,player),stats.knockbackResistance].map((v,i)=>
        <span key={i} style={{top:'68.5cqw',left:(23+i*120)/5.04+'cqw',color:'#81e0c2'}}>{v}</span>)}
      <div className="loadout"><div>{describe(kit.main,player,speeds,kit)}</div>
        {kit.off!=='none' && <div>{describe(kit.off,player,speeds,kit)}</div>}</div>
    </section>
  </div>
}
