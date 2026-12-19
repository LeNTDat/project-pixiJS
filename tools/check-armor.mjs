const {chromium}=await import('playwright-core').catch(()=>import('../node_modules/runtime-check/node_modules/playwright-core/index.mjs'))
import {writeFileSync,mkdirSync} from 'node:fs'
const dest='docs/armor/';mkdirSync(dest,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1250,height:850}})
p.on('pageerror',e=>console.log('ERROR',e.message))
await p.goto(new URL('../docs/armor/playback.html',import.meta.url).href,{timeout:60000})
await p.waitForFunction(()=>window.review,null,{timeout:14000})
await p.locator('#play').click()
await p.getByLabel('Collection').selectOption('Mithril')
await p.getByLabel('Head').selectOption('Steel')
await p.getByRole('combobox',{name:'Action',exact:true}).selectOption('bow_draw')
await p.locator('#next').click()
await p.screenshot({path:dest+'player.png'})
const result=await p.evaluate(()=>{
 const {render,times,keys,pause}=review;pause(true)
 const full=n=>Array(5).fill(n)
 const sheets={},mix=[[23,4,24,11,12],[15,14,26,13,1],[21,5,3,22,14],[13,25,15,24,26],[2,1,21,5,4]]
 const all=[21,22,23,24,25,26,1,2,3,4,5,11,12,13,14,15]
 function sheet(name,rows,cols,w=92,height=110){
  const c=document.createElement('canvas');c.width=w*cols;c.height=Math.ceil(rows.length/cols)*height
  const ctx=c.getContext('2d');ctx.fillStyle='#202e47';ctx.fillRect(0,0,c.width,c.height)
  rows.forEach(([ids,k='idle',i=0,m='idle',left=false,back=false,main='Auto',guard='shield',angle=0],j)=>{
   const img=render(ids,k,i,m,left,back,main,guard,angle)
   const x=j%cols*w,y=Math.floor(j/cols)*height
   ctx.fillStyle='#384b66';ctx.fillRect(x,y+101,w,1);ctx.drawImage(img,80-w/2,0,w,height,x,y,w,height)
  })
  sheets[name]=c.toDataURL()
  const big=document.createElement('canvas');big.width=c.width*4;big.height=c.height*4
  const z=big.getContext('2d');z.imageSmoothingEnabled=false;z.drawImage(c,0,0,big.width,big.height);sheets[name+'-4x']=big.toDataURL()
 }
 sheet('materials',[0,...all.slice(0,6)].map(n=>[full(n)]),7)
 sheet('sets',all.slice(6,11).map(n=>[full(n)]),5)
 sheet('hybrids',all.slice(11).map(n=>[full(n)]),5)
 sheet('mixed',mix.map(v=>[v]),5)
 sheet('motion',['run','roll','jump_air','bow_draw','sword_cut','staff_cast','block_hold','throw_star'].flatMap((k,j)=>[0,1,2,3].map(i=>[full([4,26,5,24,3,2,25,15][j]),k,Math.round((times(k).length-1)*i/3),i===1?'walk':i===2?'run':'idle',false,i===2,'Auto','shield',i*25-40])),4,150,120)
 let checks=0
 const timing=Object.fromEntries(keys.map(k=>[k,times(k)]))
 for(const n of all)for(const k of keys)for(let i=0;i<times(k).length;i++)for(const dir of [false,true]){
   for(const gait of ['idle','walk','run','jump_air']){
    render(full(n),k,i,gait,dir,dir,'Auto',dir?'spellbook':'shield',dir?-55:55,false);checks++
   }
 }
 return {sheets,checks,timing}
})
for(const [name,data] of Object.entries(result.sheets))writeFileSync(dest+name+'.png',Buffer.from(data.split(',')[1],'base64'))
delete result.sheets
writeFileSync(dest+'timing.json',JSON.stringify(result,null,2))
console.log(result.checks,Object.keys(result.timing).length,Object.values(result.timing).flat().length)
}finally{await b.close()}
