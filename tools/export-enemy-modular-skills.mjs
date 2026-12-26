import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const game=process.cwd()
const art=path.resolve(process.argv[2]??'../Pixel_art_agent')
const source=path.join(art,'scripts/build-enemy-skills.mjs')
const output=path.join(game,'src/assets/enemy-modular')
fs.mkdirSync(output,{recursive:true})
const bundleDir='.enemy-modular-skills-'+process.pid
const scratch=path.join(art,'assets/enemies',bundleDir)
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const strip=String.raw`  for key in pairs(imgs) do
   if key:match('/Main%-hand$') or key:match('/Off%-hand$') or key:match('/Knuckles$') or key:match('/Quiver$') or key:match('/Carried blade$') then
    imgs[key]=nil
   end
  end
  flush()
  local pic=`
const sourceScript=fs.readFileSync(source,'utf8')
 .replace("const out='assets/enemies/skills'","const out='assets/enemies/"+bundleDir+"'")
 .replace('"old..\'/skills\'"','"old..\'/'+bundleDir+'\'"')
 .replace("local kit={Chest='leather',Feet='leather',main=spec[7]","local kit={main=spec[7]")
 // Substitute within the existing patch without changing the compiler's validation.
 .replace("  flush()\n  local pic=`)",()=>strip+'`)')
const entry=path.join(art,'scripts','.run-'+bundleDir+'.mjs')
try{
 fs.writeFileSync(entry,sourceScript)
 execFileSync(process.execPath,[entry,'goblin','orc','dodge'],{cwd:art,stdio:'inherit'})
 const result={}
 const skills=read(path.join(game,'src/assets/enemies/skills.json'))
 const rows=read(path.join(art,'assets/enemies/skills/metadata/compatibility.json')).rows
 for(const species of ['goblin','orc','dodge']){
  const dir=path.join(scratch,species)
  const meta=read(path.join(dir,'animations.json'))
  for(const [action,c] of Object.entries(meta.states)){
   const row=rows.find(r=>r.clips[species]?.tag===action&&r.clips[species].source.includes('/'+species+'/'))
   const skill=skills.find(s=>s.id===row?.skillId)
   const dodge=species==='dodge'
   if(!dodge&&skill?.clips[species]?.ms.length!==c.poses.length)continue
   const key=dodge?'dodge-'+action:'skill-'+species+'-'+skill.id
   const clip={...c,sheets:c.sheets.map(s=>{
    fs.copyFileSync(path.join(dir,s.file),path.join(output,key+'-'+s.file))
    return s
   })}
   result[key]={width:meta.width,height:meta.height,anchor:c.anchor??meta.anchor,states:{[action]:clip}}
   console.log(key)
  }
 }
 fs.writeFileSync(path.join(output,'skills.json'),JSON.stringify(result)+'\n')
}finally{
 fs.rmSync(entry,{force:true})
 fs.rmSync(scratch,{force:true,recursive:true})
}
