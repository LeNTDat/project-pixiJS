import {createServer} from 'vite'
import {writeFileSync,mkdirSync} from 'node:fs'
const {chromium}=await import('playwright-core').catch(()=>import('../node_modules/runtime-check/node_modules/playwright-core/index.mjs'))
const dest='docs/materials/';mkdirSync(dest,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:4321,open:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(server.resolvedUrls.local[0]+'tools/armor.html')
 await page.waitForFunction(()=>window.review)
 const files=await page.evaluate(async()=>{
  const {render,times,keys,pause}=review;pause(true)
  const {names,rows}=(await import('/src/assets/standard/rig.json')).default
  const ids=Object.keys(rows);ids.splice(6,0,'melee_2h')
  const result={}
  const canvas=(w,h)=>{
   const c=document.createElement('canvas');c.width=w;c.height=h
   const g=c.getContext('2d');g.imageSmoothingEnabled=false
   g.fillStyle='#10192d';g.fillRect(0,0,w,h);return g
  }
  function save(g,name){
   result[name]=g.canvas.toDataURL().split(',')[1]
   const big=canvas(g.canvas.width*3,g.canvas.height*3)
   big.drawImage(g.canvas,0,0,big.canvas.width,big.canvas.height)
   result[name+'-3x']=big.canvas.toDataURL().split(',')[1]
  }
  function label(g,x,y,str){g.fillStyle='#d3e7ff';g.font='bold 11px monospace';g.fillText(str,x,y)}
  async function load(path){
   const img=new Image();img.src='/src/assets/'+path+'.png';await img.decode();return img
  }
  const catalog=canvas(120+6*108,24*66+30),ground=canvas(120+6*108,24*46+30),audit=canvas(120+6*108,8*48+30)
  const armor=['Head','Chest','Hands','Legs','Feet','Ring','Necklace','Seal']
  const eq=canvas(120+6*160,24*120+30)
  for(const [col,name] of names.entries()){
   const mat=name.toLowerCase(),x=120+108*col
   for(const g of [catalog,ground,audit])label(g,x+10,19,name)
   label(eq,130+160*col,19,name)
   for(const [i,k] of armor.entries()){
    const y=30+48*i
    label(audit,9,y+25,k)
    if(i>=5){label(audit,x+7,y+20,'SHARED');label(audit,x+7,y+35,'No variant')}
    else {const icon=await load('inventory/item-'+mat+'-'+k);audit.drawImage(icon,x+30,y+3)}
   }
   const single=canvas(432,6*66+30);label(single,8,18,name)
   for(const [i,k] of ids.entries()){
    const y=30+i*66,z=30+i*46,ey=30+i*120,gs=k==='melee_2h'
    const title=({melee_1h:'Sword',melee_2h:'Great Sword',staff:'Staff 2H'})[k]??k.replaceAll('_',' ')
    label(catalog,8,y+36,title);label(ground,8,z+23,title);label(eq,8,ey+60,title)
    const icon=await load('inventory/item-'+(gs&&!col?'':mat+'-')+k)
    ground.fillStyle='#3b536b';ground.fillRect(x,z+39,108,2)
    ground.drawImage(icon,x+33,z+39-icon.height)
    const img=await load(gs?'greatsword/blades':'standard/'+k)
    const {w,h}=gs?{w:96,h:32}:rows[k]
    const draw=(g,X,Y)=>{
     g.fillStyle=i%2?'#172540':'#202f49';g.fillRect(X,Y,107,65)
     const pair=k==='dual_dagger'
     for(const offset of pair?[-7,7]:[0])
      g.drawImage(img,gs?0:w*col,gs?32*col:0,w,h,X+54-Math.floor(w/2),Y+29-Math.floor(h/2)+offset,w,h)
     if(k==='bow'){g.strokeStyle='#deb';g.beginPath();g.moveTo(X+49,Y+5);g.lineTo(X+33,Y+29);g.lineTo(X+49,Y+53);g.stroke()}
    }
    draw(catalog,x,y)
    const sx=i%4*108,sy=30+Math.floor(i/4)*66
    draw(single,sx,sy);label(single,sx+5,sy+61,title)
    const hand=i>=18,pack=k.endsWith('quiver')
    const main=pack?k==='arrow_quiver'?'bow':'crossbow':hand?'melee_1h':k
    const frame=render(Array(5).fill(21+col),hand&&!pack?'block_hold':'idle',0,'idle',false,false,main,hand?k:'none')
    eq.drawImage(frame,120+160*col-(gs?35:0),ey-(gs?62:0))
   }
   save(single,mat)
  }
  save(catalog,'catalog');save(ground,'ground');save(audit,'audit');save(eq,'equipped')
  let checked=0,raster=0
  const gaps=[]
  const samples=canvas(160,120)
  for(const [id,clips] of Object.entries({melee_1h:['sword_cut','sword_return','sword_finish'],melee_2h:['gs_slash','gs_thrust'],great_hammer:['great_sweep','great_finish'],great_axe:['great_sweep','great_finish'],spear:['thrust','lunge'],polearm:['pole_drive','pole_sweep'],dagger:['knife_rise','knife_reverse','knife_drive'],dual_dagger:['knife_rise','knife_off','knife_cross','knife_drive'],cestus:['jab','punch','uppercut'],bow:['bow_draw','bow_aim','bow_release'],crossbow:['crossbow_fire','crossbow_reload'],wand:['wand_cast'],staff:['staff_cast'],fist:['block_start','block_hold','block_end']})){
   for(const k of clips)for(const m of ['idle','walk','run','jump_air'])for(const i of times(k).keys()){
    const img=render([0,0,0,0,0],k,i,m,false,false,id,'shield')
    const wide=img.width===240
    samples.clearRect(0,0,160,120)
    samples.drawImage(img,wide?-35:0,wide?-62:0)
    const a=samples.getImageData(60,48,44,26).data
    for(let y=0;y<26;y++){
     let used=0
     for(let x=0;x<44;x++)if(a[4*(44*y+x)+3])used++
     if(!used){gaps.push([id,k,m,i,y]);break}
    }
    raster++
   }
  }
  if(gaps.length)throw Error(JSON.stringify(gaps.slice(0,10)))

  for(const k of keys){
   const weapons=k.startsWith('knife_')?['dagger','dual_dagger']:/jab|punch|uppercut/.test(k)?['cestus']:/great_/.test(k)?['great_hammer','great_axe']:k.startsWith('pole_')?['polearm']:['Auto']
   for(const main of weapons)for(const left of [false,true])for(const ids of [[0,0,0,0,0],[21,21,21,21,21],[15,15,15,15,15],[23,4,24,11,12]])
   for(const m of ['idle','walk','run','jump_air'])for(const i of times(k).keys()){
    render(ids,k,i,m,left,false,main,'shield',0,false);checked++
   }
  }
  return {result,checked,raster}
 })
 for(const [key,value] of Object.entries(files.result))writeFileSync(dest+key+'.png',Buffer.from(value,'base64'))
 console.log('Pose transforms checked',files.checked,'Torso rasters',files.raster)
}finally{await browser.close();await server.close()}

