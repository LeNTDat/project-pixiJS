import fs from 'node:fs'
import path from 'node:path'
const src=path.resolve(process.argv[2]??'../Pixel_art_agent/assets/enemies/skills')
const out=path.resolve('src/assets/enemies')
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const config=read(out+'/skills.json')
const rows=read(src+'/metadata/compatibility.json').rows
for(const spec of config){
 const row=rows.find(r=>r.skillId===spec.id)
 if(!row)throw Error(spec.id)
 spec.weapon=row.main
 for(const [species,c] of Object.entries(row.clips)){
  const dir=path.dirname(path.resolve(src,'metadata',c.source))
  const meta=read(dir+'/animations.json')
  const clip=meta.states[c.tag]
  const poses=clip.poses.map(p=>({projectileOrigin:p.projectileOrigin??null,effectOrigin:p.effectOrigin??p.weaponTip??null,off:p.off??null}))
  if(spec.clips[species]&&!process.argv.includes('--refresh-clips')){
   spec.clips[species].poses=poses
   continue
  }
  const sheets=clip.sheets.map((sheet,index)=>{
   const file='skill-'+species+'-'+c.tag+'-'+index+'.png'
   fs.copyFileSync(dir+'/'+sheet.file,out+'/'+file)
   return {...sheet,file}
  })
  spec.clips[species]={ms:c.playback.ms,sheets,width:meta.width,height:meta.height,anchor:clip.anchor??meta.anchor,
   poses}
 }
}
fs.writeFileSync(out+'/skills.json',JSON.stringify(config)+'\n')
