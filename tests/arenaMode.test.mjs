import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'

test('production Dashboard defaults to isolated Arena tools and the release flag opts out',async()=>{
 const key='VITE_ARENA_TESTING'
 const previous=process.env[key]
 try{
  for(const enabled of [true,false]){
   delete process.env[key]
   if(!enabled)process.env[key]='false'
   const result=await build({
    configFile:false,
    envFile:false,
    logLevel:'silent',
    mode:'production',
    build:{
     write:false,
     minify:false,
     lib:{entry:'src/pixi/arenaMode.ts',formats:['es']},
    },
   })
   const code=result[0].output[0].code
   const flags=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
   assert.equal(flags.arenaTools,enabled)
   assert.equal(flags.isolatedArena,enabled)
   assert.equal(flags.equipmentLab,enabled)
   assert.equal(flags.enemiesLab,enabled)
  }
 }finally{
  if(previous===undefined)delete process.env[key]
  else process.env[key]=previous
 }
})
