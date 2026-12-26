import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'

// Reuse the authored Enemy rig and runtime exporter from the adjacent artwork project.
const art=path.resolve(process.argv[2]??'../Pixel_art_agent')
const original=fs.readFileSync(path.join(art,'scripts/export-enemy-runtime-kits.mjs'),'utf8')
const kits={
 holster:[null,null,'unarmed'],
 'sword-empty':['melee_1h',null,'slash'],
 'hammer-big_shield':['hammer','big_shield','slash'],
 'mace-shield':['mace','shield','slash'],
 'wand-shield':['wand','shield','magic_1h'],
 'staff1-spellbook':['staff_1h','spellbook','magic_1h'],
 'staff1-empty':['staff_1h',null,'magic_1h'],
 'wand-empty':['wand',null,'magic_1h'],
 'bow-empty':['bow',null,'bow'],
 'crossbow-empty':['crossbow',null,'crossbow'],
}
const patched=original
 .replace(/const kits=\{[\s\S]*?\n\}/,'const kits='+JSON.stringify(kits))
 .replace("out+'/skillKits.json'","out+'/equipmentKits.json'")
const entry=path.join(art,'.phase32-equipment-export-'+process.pid+'.mjs')
try{
 fs.writeFileSync(entry,patched)
 execFileSync(process.execPath,[entry],{cwd:art,stdio:'inherit'})
}finally{
 fs.rmSync(entry,{force:true})
}
