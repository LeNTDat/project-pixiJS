import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=await import('playwright-core').catch(()=>import('../node_modules/runtime-check/node_modules/playwright-core/index.mjs'))
const phase=process.argv[2]||'after',dir='docs/size/'
mkdirSync(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:4297,open:false}})
await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
// Observe the real scene in this isolated Chrome context only.
await p.route('**/src/pixi/character.ts*',async route=>{
 const res=await route.fetch()
 const body=(await res.text()).replace('view.root.scale.set(sign', 'window.sceneRig=view.root;view.root.scale.set(sign')
 await route.fulfill({response:res,body})
})
await p.goto(server.resolvedUrls.local[0]+'dashboard?equipment-lab')
await p.waitForSelector('.character-stage canvas')
await p.evaluate(async()=>{
 const {useStoreData}=await import('/src/stores/storeData.ts')
 const {starter,bagSize}=await import('/src/pixi/inventory.ts')
 const {draft,grant}=await import('/src/pixi/lab.ts')
 const state=useStoreData.getState()
 window.display=state.setDisplay
 const names=['Crimson','None','Iron','Steel','Platinum','Mithril','Orichalcum','Adamantite','Celestial','Bastion','Shadow','Sage','Bare','Full Crimson']
 window.names=names
 window.swap=n=>{
  let v={...starter(n===12?{enabled:false}:{main:'bow'}),level:40}
  if(n!==12)for(const slot of ['Head','Hands','Legs','Feet','Chest']){
   const chest=slot==='Chest'
   if(chest&&n===1)continue
   const set=n===13?1:chest?(n===0?1:n>=8?n-6:0):0
   v=grant(v,draft(set?'set'+set+'_'+slot:slot,{material:chest&&!set?names[n]:'Iron'}),true)
  }
  state.setInventory(v)
 }
 const draw=CanvasRenderingContext2D.prototype.drawImage
 window.framesByCanvas=new WeakMap()
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  if(this.canvas.matches('.inventory-panel canvas,.lab-portrait,.status-panel canvas')){
   const w=img.width,h=img.height,ctx=img.getContext('2d'),a=ctx.getImageData(0,0,w,h).data
   let l=w,r=0,t=h,b=0
   for(let i=0;i<a.length/4;i++)if(a[4*i+3]){l=Math.min(l,i%w);r=Math.max(r,i%w+1);t=Math.min(t,Math.floor(i/w));b=Math.max(b,Math.floor(i/w)+1)}
   framesByCanvas.set(this.canvas,{w,h,l,r,t,b,args,ratio:args[2]/w})
  }
  return draw.call(this,img,...args)
 }
 display({resolution:'1280',scale:3});swap(0)
})
await p.waitForTimeout(450)
await p.keyboard.press('i')
await p.waitForSelector('.inventory-panel canvas')
const capture=async(selector,n)=>p.evaluate(async([selector,n])=>{
 swap(n);await new Promise(r=>setTimeout(r,185))
 const canvas=document.querySelector(selector)
 return framesByCanvas.get(canvas)
},[selector,n])
const rows=[]
await p.evaluate(()=>{
 const c=document.createElement('canvas');c.width=600;c.height=4*128
 const ctx=c.getContext('2d');ctx.fillStyle='#172339';ctx.fillRect(0,0,c.width,c.height)
 ctx.font='12px monospace';ctx.textAlign='center'
 window.record=n=>{
  const x=(n%6)*100,y=Math.floor(n/6)*128
  ctx.fillStyle='#fff1c5';ctx.fillText(names[n],x+50,y+14)
  ctx.drawImage(document.querySelector('.inventory-panel canvas'),x,y+20)
 }
 window.sheet=()=>{
  const out=document.createElement('canvas');out.width=1200;out.height=768
  const a=out.getContext('2d');a.imageSmoothingEnabled=false;a.drawImage(c,0,0,1200,1024)
  for(let i=0;i<3;i++)for(const h of [6,35,65,95]){
   a.fillStyle=h===95?'#face87':'#76e3f488'
   a.fillRect(0,2*(i*128+20)+Math.round(2*(9+(12+h)*.8)),1200,1)
  }
  return out.toDataURL()
 }
})
for(let n=0;n<14;n++){
 const row=await capture('.inventory-panel canvas',n)
 rows.push(row)
 await p.evaluate(n=>record(n),n)
 console.log(n,row?.r-row?.l,row?.ratio,row?.args)
 if(n===0||n===1||n===2)await p.locator('.inventory-panel').screenshot({path:dir+phase+n+'.png'})
}
writeFileSync(dir+phase+'-guides.png',Buffer.from((await p.evaluate(()=>sheet())).split(',')[1],'base64'))
console.log(await p.evaluate(()=>window.sceneRig?.scale.x))
writeFileSync(dir+phase+'.json',JSON.stringify(rows,null,2))
if(phase==='after'){
 const check=row=>assert(Math.abs(row.ratio-.8)<1e-6&&row.args[0]===-20&&row.args[1]===9)
 rows.forEach(check)
 const results=[]
 await p.keyboard.press('Escape')
 await p.waitForSelector('.inventory-panel',{state:'hidden'})
 for(const width of [1280,1920]){
  const height=width*9/16
  await p.setViewportSize({width,height})
  for(const scale of [1,2,3,4]){
   await p.evaluate(({width,scale})=>{display({resolution:String(width),scale});swap(0)},{width,scale})
   await p.waitForTimeout(180)
   const transforms=await p.evaluate(async()=>{
    const out=[]
    for(const n of [0,1,2,10,0,1,2,0]){
     swap(n)
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     const r=sceneRig
     out.push([Math.abs(r.scale.x),r.scale.y,r.pivot.x,r.pivot.y,r.x,r.y])
    }
    return out
   })
   for(const v of transforms)assert.deepEqual(v,[scale,scale,50,95,width/2,Math.round(height*.8)])
   await p.keyboard.press('i')
   await p.waitForSelector('.inventory-panel canvas')
   check(await capture('.inventory-panel canvas',1))
   await p.keyboard.press('Escape')
   results.push({width,height,scale,swaps:transforms.length,transform:transforms[0]})
  }
  await p.keyboard.press('c')
  await p.waitForSelector('.status-panel canvas')
  check(await capture('.status-panel canvas',10))
  await p.keyboard.press('Escape')
  await p.locator('.lab-launch').click()
  await p.getByRole('button',{name:'Character Preview',exact:true}).click()
  for(const i of [0,1,2,0])check(await capture('.lab-portrait',i))
  await p.locator('.equipment-lab').screenshot({path:dir+'lab-'+width+'.png'})
  await p.getByLabel('Close lab').click()
 }
 await p.evaluate(()=>{display({scale:3});window.shots=[];window.addEventListener('combat',e=>{if(e.detail.type==='projectile_release')shots.push(e.detail.origin)})})
 await p.mouse.move(1550,700)
 for(const n of [0,1,2]){
  await p.evaluate(n=>swap(n),n)
  await p.waitForTimeout(300)
  await p.screenshot({path:dir+'world-'+n+'.png'})
  await p.mouse.down();await p.waitForTimeout(900);await p.mouse.up();await p.waitForTimeout(1000)
 }
 const shots=await p.evaluate(()=>window.shots)
 console.log('shots',shots)
 assert(shots.length>=3)
 for(const pos of shots)assert.deepEqual(pos,shots[0])
 writeFileSync(dir+'runtime.json',JSON.stringify({results,shots},null,2))
}


assert.deepEqual(errors,[])
}finally{await b.close();await server.close()}
