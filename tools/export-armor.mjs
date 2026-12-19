// Standalone offline review file. Separate from the game's production entry.
import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const result=await build({configFile:false,publicDir:false,build:{target:'esnext',write:false,assetsInlineLimit:1e7,rolldownOptions:{input:'tools/armor.js',output:{codeSplitting:false}}}})
const chunks=result.output.filter(f=>f.type==='chunk')
if(chunks.length!==1)throw Error('Expected a single review script')
const src='data:text/javascript;base64,'+Buffer.from(chunks[0].code).toString('base64')
mkdirSync('docs/armor',{recursive:true})
writeFileSync('docs/armor/playback.html',readFileSync('tools/armor.html','utf8').replace('./armor.js',src))
