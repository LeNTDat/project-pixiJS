import {Application,Rectangle,Assets} from 'pixi.js'
import {loadEquipment,loadStrips} from '../src/pixi/gearTextures'
import {createEquipmentView} from '../src/pixi/equipmentView'
import {armorCells,armorTexture,owners} from '../src/pixi/armor'
import {clips} from '../src/pixi/combat'
import {profiles} from '../src/pixi/arsenal'
import {sets} from '../src/pixi/content'
import motions from '../src/assets/characters/base/animations.json'
import guards from '../src/assets/characters/combat/actions.json'
import royal from '../src/assets/sets/royal.png'
import worn from '../src/assets/sets/worn.png'
import aim from '../src/assets/characters/aim.png'
const $=s=>document.querySelector(s),form=$('form')
function field(name,options){
 const l=document.createElement('label'),s=document.createElement('select')
 l.textContent=name;l.append(s);form.append(l)
 for(const k of options)s.add(new Option(k,k))
 return s
}
const materials=['Iron','Steel','Platinum','Mithril','Orichalcum','Adamantite']
const collections=['None',...materials,...sets.filter(s=>s.id<6||s.id>10).map(s=>s.name)]
const group=field('Collection',collections)
const controls=owners.map(slot=>field(slot,collections.filter(k=>materials.includes(k)||k==='None'||sets.find(s=>s.name===k)?.pieces.some(p=>p.key===slot))))
const moves=motions.states,action=field('Action',[...Object.keys(moves),...Object.keys(guards),...Object.keys(clips)])
const move=field('During action',['idle','walk','run','jump_air','jump_up','jump_fall'])
const facing=field('Facing',['Right','Left']),reverse=field('Travel',['Forward','Backward'])
const weapon=field('Weapon',['Auto',...Object.keys(profiles)]),off=field('Guard',['shield','big_shield','spellbook','orb','none'])
const aimAngle=field('Aim °',[0,-75,-45,-20,20,45,75]),speed=field('Playback ×',[1,.25,.5,1.5,2])
const app=new Application()
await app.init({width:160,height:120,backgroundAlpha:0,antialias:false,autoStart:false,resolution:1,roundPixels:true})
const gear=await loadEquipment(),icons={}
await loadStrips(gear)
for(const [k,url] of Object.entries({aim,royal,worn})){
 const t=await Assets.load(url);t.source.scaleMode='nearest';(k==='aim'?gear:icons)[k]=t
}
await Promise.all(Object.keys(armorCells).map(async id=>icons['armor'+id]=await armorTexture(+id)))
const view=createEquipmentView(gear,icons)
const times=k=>moves[k]?.ms??(guards[k]??clips[k]).frames.map(p=>p.ms)
function kit(ids){
 const layers={},armor={}
 ids.forEach((id,i)=>{
  const k=owners[i]
  if(id>20){armor[k]=materials[id-21];layers[k]=k}
  else if(id&&sets[id-1].pieces.some(p=>p.key===k))layers[k]='set'+id+'_'+k
 })
 return {layers,armor,enabled:true,motion:'slash',main:'fist',off:'none'}
}
function profile(k){
 if(k.startsWith('bow'))return 'bow'
 if(k.startsWith('crossbow'))return 'crossbow'
 if(k.startsWith('staff'))return 'staff'
 if(k.startsWith('wand'))return 'wand'
 if(k==='throw_star')return 'shuriken'
 if(/punch|uppercut|jab/.test(k))return 'fist'
 if(k.startsWith('knife_'))return 'dual_dagger'
 if(k.startsWith('gs_'))return 'melee_2h'
 if(/heavy|great/.test(k))return 'great_axe'
 if(/pole|thrust|lunge/.test(k))return 'spear'
 if(k.startsWith('stab'))return 'dagger'
 return clips[k]||guards[k]?'melee_1h':'fist'
}
function render(ids,k,i,m='idle',left=false,back=false,main='Auto',guard='shield',angle=0,capture=true){
 const outfit=kit(ids),isGuard=k.startsWith('block')
 outfit.main=main==='Auto'?profile(k):main
 if(outfit.main==='melee_2h')outfit.sword=ids.includes(15)?'Dragon':materials[ids[0]-21]??'Iron'
 if(isGuard)outfit.off=guard
 const mat=materials[ids[0]-21]??'Iron'
 outfit.standard={main:mat,off:mat}
 if(guard.endsWith('_quiver')){outfit.standard.quiver=mat;outfit.off='none'}
 const gait=k==='staff_rest'?'idle':k==='staff_carry'&&m==='idle'?'walk':moves[k]?k:m
 const phase=moves[k]?i:i%moves[gait].ms.length
 const rad=angle*Math.PI/180
 if(k==='roll')view.drawRoll(outfit,i)
 else view.draw(outfit,clips[k]&&!['staff_carry','staff_rest'].includes(k)?k:null,clips[k]?i:0,gait,phase,1,isGuard?k:null,isGuard?i:0,[50+100*Math.cos(rad),38+100*Math.sin(rad)],rad,back)
 for(const s of view.root.children)if(s.visible&&(!s.texture?.width||!Number.isFinite(s.x+s.y+s.rotation)))throw Error(k+' '+i)
 if(!capture)return
 const wide=outfit.main==='melee_2h'||k.startsWith('gs_')
 const frame=wide?new Rectangle(-65,-68,240,192):new Rectangle(-30,-6,160,120)
 const image=app.renderer.extract.canvas({target:view.root,frame,resolution:1})
 const c=$('#native'),ctx=c.getContext('2d')
 c.width=frame.width;c.height=frame.height;ctx.save()
 if(left){ctx.translate(c.width,0);ctx.scale(-1,1)}
 ctx.drawImage(image,0,0);ctx.restore()
 const big=$('#large').getContext('2d')
 big.canvas.width=c.width*4;big.canvas.height=c.height*4;big.imageSmoothingEnabled=false;big.drawImage(c,0,0,c.width*4,c.height*4)
 return c
}
let index=0,playing=true,elapsed=0,last=performance.now()
function show(){
 const ids=controls.map(s=>materials.includes(s.value)?21+materials.indexOf(s.value):sets.find(v=>v.name===s.value)?.id||0)
 render(ids,action.value,index,move.value,!!facing.selectedIndex,!!reverse.selectedIndex,weapon.value,off.value,+aimAngle.value)
 const t=times(action.value)
 $('output').textContent='1× / 4×   ·   '+(index+1)+' of '+t.length+'   ·   '+t[index]+' ms'
}
function pause(v){playing=!v;$('#play').textContent=v?'Play':'Pause'}
function step(n){const len=times(action.value).length;index=(index+n+len)%len;elapsed=0;show()}
$('#prev').onclick=()=>{pause(true);step(-1)}
$('#next').onclick=()=>{pause(true);step(1)}
$('#play').onclick=()=>pause(playing)
group.onchange=()=>controls.forEach(s=>{s.value=group.value;if(!s.value)s.value='None'})
form.onchange=()=>{index=0;elapsed=0;show()}
group.value='Platinum';group.onchange();action.value='walk';show()
function tick(now){
 elapsed+=playing?(now-last)*+speed.value:0;last=now
 if(playing&&elapsed>=times(action.value)[index]){const left=elapsed-times(action.value)[index];step(1);elapsed=Math.min(100,left)}
 requestAnimationFrame(tick)
}
window.review={render,times,keys:[...action.options].map(o=>o.value),pause}
requestAnimationFrame(tick)
