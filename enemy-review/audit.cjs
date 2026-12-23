const fs=require('fs'),sharp=require('sharp'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex')
const game='src/assets/',art='../../project-art/Pixel_art_agent/',out='enemy-review/'
const base='characters/base/', cfg=JSON.parse(fs.readFileSync(game+base+'animations.json'))
const data={},raw={}
async function scan(key,dir,source,ms,loop){
 const files=fs.readdirSync(dir).filter(n=>n.endsWith('.png')).sort()
 const seen=new Map,frames=[],gaps=[]
 for(const file of files){
  const b=fs.readFileSync(dir+'/'+file), n=+file.match(/\d+/)[0]
  const {data:p,info:{width:w,height:h}}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  let x=w,y=h,r=-1,d=-1
  for(let j=0;j<w*h;j++)if(p[4*j+3]){x=Math.min(x,j%w);y=Math.min(y,Math.floor(j/w));r=Math.max(r,j%w);d=Math.max(d,Math.floor(j/w))}
  if(r<0){x=y=0}
  const id=hash(p)
  if(!seen.has(id))seen.set(id,[])
  seen.get(id).push(n)
  frames.push({file,n,w,h,x,y,width:r-x+1,height:d-y+1,bottom:d+1,sha256:hash(b),pixels:id,ms:ms?.[frames.length]??null})
  raw[key]??=[];raw[key].push(b)
 }
 for(let i=1;i<=frames.at(-1).n;i++)if(!frames.some(f=>f.n===i))gaps.push(i)
 data[key]={source,frames,unique:seen.size,repeats:[...seen.values()].filter(g=>g.length>1),gaps,loop:loop??null,anchor:ms?cfg.origin:null}
}
const bg='#141e2c'
async function sheet(name,w,h,text,images=[]){
 const svg='<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg"><style>text{font:11px Arial;fill:#ccd9e8}.title{font:bold 14px Arial;fill:#85e2cf}.sub{fill:#f8c981}</style>'+text.map(([x,y,s,c])=>c==='line'?'<path d="M0 '+y+' H'+w+'" stroke="#537284"/>':'<text class="'+(c||'')+'" x="'+x+'" y="'+y+'">'+s+'</text>').join('')+'</svg>'
 const buf=await sharp({create:{width:w,height:h,channels:4,background:bg}}).composite([{input:Buffer.from(svg)},...images]).png().toBuffer()
 fs.writeFileSync(out+name+'.png',buf)
 await sharp(buf).resize(w*4,h*4,{kernel:'nearest'}).toFile(out+name+'-4x.png')
}
;(async()=>{
 for(const [k,v] of Object.entries(cfg.states))await scan('Player / '+k,game+base+k,game+base+k,v.ms,v.loop)
 for(const [key,path] of Object.entries({'Unclassified':'Solider','Attack 1':'atk_1_solider','Attack 2':'archive-2','Attack 3':'archive-3','Hurt':'solider_hurt'})){
 const archive=path.startsWith('archive')
 await scan('Legacy / '+key,(archive?out:game)+path,archive?game+'atk_'+path.at(-1)+'_solider/'+(path.endsWith('2')?'sprite_frames.zip':'sprite_frames (1).zip')+'!frames':game+path)
 }
 const idle='Player / idle'
 const targets={Goblin:[6,8,8,70],Orc:[6,8,8,125],Slime:[6,6,8,40],Dragon:[8,12,12,250]}
 const variants='Green Blue Red Yellow Purple Cyan Pink Black White Orange'.split(' ')
 const audit={art:'Pixel_art_agent @ 20eb923',game:'project-pixiJS @ 4abeba5',targets,variants,activeFound:[],legacyIdentity:'Unverified',data}
 for(const [k,v] of Object.entries(data))console.log(k,v.frames.length,v.unique,JSON.stringify(v.repeats),Math.min(...v.frames.map(f=>f.bottom)),Math.max(...v.frames.map(f=>f.bottom)))
 console.log('Idle matches art',data[idle].frames.every(f=>f.sha256===hash(fs.readFileSync(art+'assets/character-base-animations/idle/'+f.file))))
 fs.writeFileSync(out+'inventory.json',JSON.stringify(audit,null,2))
 for(const [key,frames] of Object.entries(raw))data[key].frames.forEach((f,i)=>f.url='data:image/png;base64,'+frames[i].toString('base64'))
 fs.writeFileSync(out+'assets.js','const audit='+JSON.stringify(audit))
 for(const [k,v] of Object.entries(data))if(k.startsWith('Legacy')){
 const pixels=await Promise.all(raw[k].map(b=>sharp(b).ensureAlpha().raw().toBuffer()))
 await sharp(Buffer.concat(pixels),{raw:{width:100,height:100*pixels.length,channels:4,pageHeight:100}}).gif({delay:pixels.map(()=>100),loop:0,keepDuplicateFrames:true}).toFile(out+k.replace(' / ','-').replace(' ','-')+'.gif')
 }
 const labels=[[15,22,'01    /    NATIVE SCALE     +     BASELINE AT Y 260','title'],[0,260,'','line'],[34,280,'Player   89 px'],[34,295,'100%','sub']]
 Object.entries(targets).forEach(([name,t],i)=>{const x=155+115*i;labels.push([x,280,name],[x,295,'Target '+t[3]+'%','sub'],[x,245,'No export'])})
 await sheet('comparison',630,310,labels,[{input:raw[idle][0],left:16,top:165}])
 await sheet('slimes',550,132,[[12,21,'SLIME    /    0 OF 10 VARIANTS LOCATED','title'],...variants.flatMap((n,i)=>[[12+i%5*108,46+45*Math.floor(i/5),n],[12+i%5*108,61+45*Math.floor(i/5),'No export','sub']])])
 await sheet('active',540,78,[[12,22,'ACTIVE ENEMIES    /    NO ARTWORK LOCATED','title'],...Object.keys(targets).map((n,i)=>[12+130*i,53,n+'   -   missing'])])
 for(const [name,t] of Object.entries(targets))await sheet(name,480,78,[[12,22,name.toUpperCase()+'    /    NO EXPORTED FRAMES','title'],[12,55,'Idle 0 / '+t[0]+'                  Walk 0 / '+t[1]+'                  Run 0 / '+t[2],'sub']])
 let y=38,txt=[[12,21,'UNCLASSIFIED SOLDIER EXPORTS    /    NOT VERIFIED ENEMIES','title']],imgs=[]
 for(const [key,v] of Object.entries(data))if(key.startsWith('Legacy')){
 txt.push([12,y,key+'     /     '+v.frames.length+' files, '+v.unique+' unique','sub']);y+=6
 for(const [i,f] of v.frames.entries()){
 const x=12+i%11*53,t=y+Math.floor(i/11)*62
 const input=await sharp(raw[key][i]).extract({left:30,top:20,width:50,height:48}).png().toBuffer()
 imgs.push({input,left:x,top:t});txt.push([x+12,t+57,String(f.n)])
 }
 y+=Math.ceil(v.frames.length/11)*62+22
 }
 await sheet('legacy',610,y,txt,imgs)
 for(const name of ['idle','walk','run','turn_left','turn_right']){
 const file=art+'previews/character-base-animations/'+name+'.gif'
 const info=await sharp(file,{animated:true}).metadata()
 console.log(name,info.width,info.pageHeight,info.delay)
 fs.copyFileSync(file,out+'player-'+name+'.gif')
 }
})().catch(e=>{console.error(e);process.exitCode=1})

