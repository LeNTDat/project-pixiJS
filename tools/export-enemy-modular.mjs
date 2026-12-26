import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'

const root=process.cwd()
const editable=process.argv.includes('--editable')
const art=path.resolve(process.argv.slice(2).find(arg=>arg!=='--editable')??'../Pixel_art_agent')
const output=editable?path.join(art,'assets/enemies/modular'):path.join(root,'src/assets/enemy-modular')
fs.mkdirSync(output,{recursive:true})
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'src/assets/enemies',name+'.json'),'utf8'))
const source=fs.readFileSync(path.join(art,'scripts/export-enemy-runtime-kits.mjs'),'utf8')
const kits={}
const basics={sword:['melee_1h','shield','slash'],bow:['bow','arrow_quiver','bow'],heavy:['great_axe',null,'heavy'],smash:['great_hammer',null,'heavy']}
const atlases={...read('clips'),...read('skillKits'),...read('equipmentKits')}
for(const [key,atlas] of Object.entries(atlases)){
 if(!/^(goblin|orc)-/.test(key))continue
 const kit=key.slice(key.indexOf('-')+1)
 if(editable&&!['sword','heavy','smash'].includes(kit))continue
 kits[kit]=atlas.basic?[atlas.weapon,atlas.off,atlas.basic.replace(/^attack_/, '')]:basics[kit]
}

const strip=String.raw`  for key in pairs(imgs) do
   if key:match('/Main%-hand$') or key:match('/Off%-hand$') or key:match('/Knuckles$') or key:match('/Quiver$') or key:match('/Carried blade$') then
    imgs[key]=nil
   end
  end
  flush()
  local pic=`
const locomotion="m.bodyRoot=b.hip;m.head=b.head;m.weaponGrip=b.main;m.skeleton=b"
let patched=source
 .replace(/const kits=\{[\s\S]*?\n\}/,'const kits='+JSON.stringify(kits))
 .replace("const out=path.join(game,'enemies')",'const out='+JSON.stringify(output))
 .replace("out+'/skillKits.json'","out+'/clips.json'")
 .replace("||id==='orc-smash'","")
 .replace("const kit={Chest:'leather',Feet:'leather',main,","const kit={main,")
 .replace("m.bodyRoot=b.hip;m.head=b.head;m.weaponGrip=b.main",locomotion)
 .replace(" write('combat.lua',lua)",()=>` lua=lua.replace('  flush()\\n  local pic=',()=>${JSON.stringify(strip)})
 write('combat.lua',lua)`)
 .replace("'attack_'+basic,...","(id==='orc-smash'?'ground_smash':'attack_'+basic),...")
if(editable){
 patched=patched
  .replace("if(atlases[id])continue","if(fs.existsSync(out+'/'+id+'.aseprite'))continue")
  .replace("for(const state of Object.values(states))for(const sheet of state.sheets)fs.copyFileSync(folder+'/'+sheet.file,out+'/'+id+'-'+sheet.file)",
   "fs.copyFileSync(work+'/output/'+species+'-combat.aseprite',out+'/'+id+'.aseprite')")
  .replace("  fs.writeFileSync(clipPath,JSON.stringify(atlases))","")
}
const entry=path.join(art,'.enemy-modular-export-'+process.pid+'.mjs')
try{
 fs.writeFileSync(entry,patched)
 execFileSync(process.execPath,[entry],{cwd:art,stdio:'inherit'})
}finally{
 fs.rmSync(entry,{force:true})
}
