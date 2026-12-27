import {useState} from 'react'
import {useStoreData} from '../stores/storeData'
import {enemyExp,playerLevel,requiredExp,validExp} from '../pixi/progression'
import {groundId,groundLifetime} from '../pixi/ground'
import {lootRanks,lootRarities} from '../pixi/rewards'
import {materialNames} from '../pixi/treasure'
import {createInstance,type Rarity} from '../pixi/equipmentData'
import {catalog} from '../pixi/inventory'

export default function ArenaSetup(){
 const state=useStoreData()
 const [seed,setSeed]=useState(1)
 const [preset,setPreset]=useState('Veteran Legendary')
 const [rank,setRank]=useState<(typeof lootRanks)[number]>('Normal')
 const [enemyLevel,setEnemyLevel]=useState(1)
 const [species,setSpecies]=useState<'Slime'|'Goblin'|'Orc'|'Dragon'>('Goblin')
 const {inventory,training,enemies,vitals,energy}=state
 const xp=validExp(inventory.level,inventory.exp)
 function fixture(){
  if(preset==='Level 39 → 40'){
   state.setInventory({...inventory,level:39,exp:requiredExp(39)-1})
   state.rewardFixture?.({config:{species:'Orc',profile:'Warrior',kit:'sword',level:40,rank:'Normal'},x:enemies?.playerX??0},seed)
   return
  }
  if(preset==='Full Material Stash'){
   const keys=Object.keys(materialNames) as (keyof typeof materialNames)[]
   state.setInventory({...inventory,treasure:{copper:inventory.treasure?.copper??0,materials:Array.from({length:16},(_,i)=>({id:keys[i%keys.length],count:99}))}})
   return
  }
  if(preset==='Ground expiration'){
   useStoreData.setState({ground:[...state.ground,{kind:'material',id:crypto.randomUUID(),material:'goblin_ear',quantity:1,x:(enemies?.playerX??0)+80,origin:'enemy_loot',age:299000}]})
   return
  }
  const [rankName,rarityName]=preset.split(' ')
  const selectedRank=lootRanks.find(r=>r===rankName)??rank
  const rarity=lootRarities.find(value=>value===rarityName?.toUpperCase()) as Rarity|undefined
  const item=createInstance(crypto.randomUUID(),'melee_1h',catalog.melee_1h)
  item.durability=preset==='Destroyed equipment'?0:7
  const slime=preset==='Stored Slime loot'
  state.rewardFixture?.({config:{species:slime?'Slime':species,profile:slime?'Green':species==='Slime'?'Green':species==='Dragon'?'Fire Dragon':'Warrior',kit:slime?'natural':'sword',level:rarity==='SET'?Math.max(16,enemyLevel):enemyLevel,rank:selectedRank},x:(enemies?.playerX??0)+52,
   ...(slime?{stored:{items:[item],copper:125}}:preset.endsWith('equipment')?{equipped:[item]}:{})},seed,rarity)
 }
 return <details className="arena-tools">
  <summary>Arena Testing · Character Setup and Arena Controls</summary>
  <form onSubmit={e=>{
   e.preventDefault()
   const data=new FormData(e.currentTarget)
   const level=playerLevel(Number(data.get('level')))
   const player={...training.player}
   for(const key of Object.keys(player) as (keyof typeof player)[])player[key]=Math.max(0,Math.min(999,Number(data.get(key))))
   state.setTraining({player})
   state.setInventory({...inventory,level,exp:validExp(level,Number(data.get('exp')))})
   useStoreData.setState({resourceSetup:{health:Number(data.get('hp')),mana:Number(data.get('mana')),stamina:Number(data.get('stamina'))}})
  }}>
   {Object.entries({level:inventory.level,exp:xp,...training.player,hp:Math.floor(vitals.health),mana:Math.floor(vitals.mana),stamina:Math.floor(energy)}).map(([key,value])=><label key={key} style={{display:'inline-block',margin:4}}>{key} <input name={key} type="number" min={0} defaultValue={value} style={{width:62}} required/></label>)}
   <button>Apply Character Setup</button>
  </form>
  <p>Level {inventory.level} · {requiredExp(inventory.level)?xp+' / '+requiredExp(inventory.level)+' EXP':'MAX'}</p>
  <button type="button" onClick={()=>useStoreData.setState({resourceSetup:{health:Infinity,mana:Infinity,stamina:Infinity}})}>Restore resources</button>
  <button type="button" onClick={()=>{enemies?.clear();useStoreData.setState(s=>({reset:s.reset+1,ground:[],rewardRolls:[]}))}}>Reset Arena</button>
  <button type="button" onClick={()=>enemies?.clear()}>Remove Enemies</button>
  <button type="button" onClick={()=>useStoreData.setState({ground:[],rewardRolls:[]})}>Clear ground loot</button>
  <button type="button" onClick={()=>{state.setInventory({...inventory,level:1,exp:0,treasure:{copper:0,materials:[]}});useStoreData.setState({progressionNotice:null})}}>Reset test progression</button>
  <details><summary>EXP and loot inspector</summary>
   <label>Species <select value={species} onChange={e=>setSpecies(e.target.value as typeof species)}>{['Slime','Goblin','Orc','Dragon'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Rank <select value={rank} onChange={e=>setRank(e.target.value as typeof rank)}>{lootRanks.map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Enemy Level <input type="number" min={1} max={40} value={enemyLevel} onChange={e=>setEnemyLevel(playerLevel(+e.target.value))}/></label>
   <output> Reward preview {enemyExp(inventory.level,{species,rank,level:enemyLevel})} EXP</output>
   <label>Seed <input type="number" value={seed} onChange={e=>setSeed(+e.target.value)}/></label>
   <select aria-label="Loot fixture" value={preset} onChange={e=>setPreset(e.target.value)}>{['Seeded drop','Veteran Legendary','Elite Legendary','Champion Set','Boss Rare','Boss Legendary','Boss Set','Damaged equipment','Destroyed equipment','Stored Slime loot','Full Material Stash','Ground expiration','Level 39 → 40'].map(v=><option key={v}>{v}</option>)}</select>
   <button type="button" onClick={fixture} disabled={!state.rewardFixture}>Run fixture</button>
   <ul>{state.rewardRolls.map((r,i)=><li key={i}>{r.source} · {r.id} · {r.result}</li>)}</ul>
   <ul>{state.ground.map(g=><li key={groundId(g)}>{groundId(g)} · {g.origin} · {groundLifetime(g)===Infinity?'Until map exit':Math.ceil((groundLifetime(g)-g.age)/1000)+' s'}</li>)}</ul>
  </details>
 </details>
}
