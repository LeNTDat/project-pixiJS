const fs=require('fs'), sharp=require('sharp'),assert=require('assert/strict')
const path=require('path'),root=path.resolve(__dirname,'../../../project-art/Pixel_art_agent/assets/enemies')
process.chdir(__dirname)
fs.mkdirSync('collection',{recursive:true})
const audit=JSON.parse(fs.readFileSync('assets.js','utf8').split('const audit=')[1])
const data={},images={},info={},warnings=[]
const names=['Goblin','Orc',...audit.variants.map(v=>v+' Slime'),'Dragon']
const read=p=>fs.readFileSync(p)
function measure(p,w,h){
 let x=w,y=h,u=0,v=0,count=0
 const bits=new Uint8Array(w*h)
 for(let j=0;j<bits.length;j++)if(p[j*4+3]){
  assert.equal(p[j*4+3],255)
  bits[j]=1;count++;const a=j%w,b=Math.floor(j/w)
  x=Math.min(x,a);u=Math.max(u,a);y=Math.min(y,b);v=Math.max(v,b)
 }
 assert(count&&x>0&&y>0&&u<w-1&&v<h-1)
 let groups=[]
 for(let i=0;i<bits.length;i++)if(bits[i]){
  const q=[i];bits[i]=0
  for(let k=0;k<q.length;k++)for(const d of [-w-1,-w,1-w,-1,1,w-1,w,w+1])if(bits[q[k]+d]){bits[q[k]+d]=0;q.push(q[k]+d)}
  groups.push(q.length)
 }
 return {x,y,width:u-x+1,height:v-y+1,bottom:v+1,count,groups}
}
async function sheet(name,w,h,items,labels,line){
 const svg='<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg">'+(line?'<path d="M0 '+line+'H'+w+'" stroke="#608991"/>':'')+labels.map(([x,y,t])=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" style="font:bold 11px Arial;fill:#bfefe7">'+t+'</text>').join('')+'</svg>'
 const buf=await sharp({create:{width:w,height:h,channels:4,background:'#192439'}}).composite([{input:Buffer.from(svg)},...items]).png().toBuffer()
 fs.writeFileSync('collection/'+name+'.png',buf)
 await sharp(buf).resize(w*4,h*4,{kernel:'nearest'}).png().toFile('collection/'+name+'-4x.png')
}
async function compare(name,list){
 let left=0,items=[],labels=[],line=name==='slimes'?76:258
 for(const k of list){
  const v=(k==='Player'?audit.data:data)[k+' / idle'],f=v.frames[0]
  const input=Buffer.from(f.url.split(',')[1],'base64')
  const width=Math.max(f.w,108)
  items.push({input,left:left+Math.floor((width-f.w)/2),top:line-v.anchor[1]})
  labels.push([left+width/2,line+20,name==='slimes'?k.split(' ')[0]:k.replace('Green ','')+'  '+f.height+' px'])
  left+=width
 }
 await sheet(name,left,line+34,items,labels,line)
}
async function film(name){
 const w=data[name+' / idle'].frames[0].w,h=data[name+' / idle'].frames[0].h
 const cols=w>300?4:6,items=[],labels=[]
 let y=0
 for(const act of ['idle','walk','run']){
  const v=data[name+' / '+act]
  for(const [i,f] of v.frames.entries()){
   const left=(i%cols)*w,top=y+Math.floor(i/cols)*(h+19)
   items.push({input:Buffer.from(f.url.split(',')[1],'base64'),left,top})
   labels.push([left+w/2,top+h+10,act+'  '+(i+1)])
  }
  y+=Math.ceil(v.frames.length/cols)*(h+19)
 }
 await sheet(name.replace('Green ',''),w*cols,y,items,labels)
}
;(async()=>{
 for(const name of names){
  const species=name.split(' ').at(-1).toLowerCase()
  const base=root+'/'+species,meta=JSON.parse(read(base+'/animations.json'))
  const sub=species==='slime'&&!name.startsWith('Green')?'/'+name.split(' ')[0].toLowerCase():''
  const w=meta.width,h=meta.height
  for(const [j,act] of ['idle','walk','run'].entries()){
   const state=meta.states[act],source=base+sub+'/'+act,frames=[],raw=[]
   const strip=await sharp(source+'.png').ensureAlpha().raw().toBuffer()
   const total=state.ms.length
   assert.equal(total,audit.targets[species[0].toUpperCase()+species.slice(1)][j])
   assert.equal(strip.length,w*h*total*4)
   for(let i=0;i<total;i++){
    const file='frame_'+String(i+1).padStart(3,'0')+'.png',buf=read(source+'/'+file)
    const p=await sharp(buf).ensureAlpha().raw().toBuffer();raw.push(p)
    for(let y=0;y<h;y++){
     const pos=(y*total+i)*w*4
     assert(p.subarray(y*w*4,(y+1)*w*4).equals(strip.subarray(pos,pos+w*4)))
    }
    const m=measure(p,w,h)
    assert(m.bottom<=meta.anchor[1])
    if(m.groups.length>1)warnings.push([name,act,i+1,m.groups])
    frames.push({file,w,h,...m,ms:state.ms[i],url:'data:image/png;base64,'+buf.toString('base64')})
   }
   const unique=new Set(raw.map(p=>p.toString('base64'))).size
   const gif='collection/'+name.replace(' ','-')+'-'+act+'.gif'
   const delay=state.ms.map((ms,i)=>10*(Math.round((i+1)*ms/10)-Math.round(i*ms/10)))
   await sharp(Buffer.concat(raw),{raw:{width:w,height:h*total,channels:4,pageHeight:h}}).gif({delay,loop:0,keepDuplicateFrames:true,dither:0}).toFile(gif)
   const check=await sharp(gif,{animated:true}).metadata();assert.equal(check.pages,total)
   const key=name+' / '+act
   data[key]={source:'assets/enemies/'+species+sub+'/'+act,frames,unique,anchor:meta.anchor,loop:state.loop,gif}
   if(j===0)console.log(name,frames[0].width,frames[0].height)
   if(unique!==total)console.log('repeats',key,unique,total)
  }
 }
 console.log('isolated',warnings.length,warnings.slice(0,5))
 fs.writeFileSync('collection/frames.js','Object.assign(audit.data,'+JSON.stringify(data)+');')
 fs.writeFileSync('collection/inventory.json',JSON.stringify(data,(k,v)=>k==='url'?undefined:v,2))
 const line=['Goblin','Orc','Green Slime','Dragon']
 await compare('comparison',['Player',...line])
 await compare('active',line)
 await compare('slimes',names.slice(2,-1))
 for(const n of line)await film(n)
 console.log('validated',Object.keys(data).length,Object.values(data).reduce((s,v)=>s+v.frames.length,0))
})().catch(e=>{console.error(e);process.exitCode=1})
