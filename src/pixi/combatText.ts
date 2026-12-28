import {BlurFilter,Container,Text} from 'pixi.js'

const colors:Record<string,number>={physical:0xfff6e0,earth:0xc08a57,fire:0xff5935,water:0x80caff,ice:0xc3ffff,wind:0x83ffda,electric:0x508aff,poison:0x83ed52,bleeding:0xff3949,heal:0x63ff98}
type Parts=Record<string,number>
type Token={text:string,color:number}

export function hitTokens(message:string,damage:number,channels:Parts){
 const tokens:Token[]=[]
 if(message!=='HEAL'&&message!=='DOT'){
  for(const text of message.trim().split(/\s+/))if(text)tokens.push({text,color:0xffcb59})
 }
 if(damage>0){
  const total=Object.values(channels).reduce((a,b)=>a+b,0)
  for(const [key,value] of Object.entries(total?channels:{physical:damage})){
   const n=total?damage*value/total:value
   if(n>0)tokens.push({text:(key==='heal'?'+':'')+(n<.005?'<0.01':Number(n.toFixed(n<1?2:1))),color:colors[key]??colors.physical})
  }
 }
 return tokens
}

function createGroup(front:Container){
 const root=front.addChild(new Container())
 const texts:Text[]=[]
 const blur=new BlurFilter({strength:.5,quality:1})
 blur.enabled=false
 root.filters=[blur]
 return {root,blur,texts,width:0,height:0,age:0,out:Infinity,offset:0,from:0,push:0}
}
type Group=ReturnType<typeof createGroup>

export function combatText<T>(front:Container){
 const queues=new Map<T,Group[]>()
 const pool:Group[]=[]
 // Continuous damage arrives every simulation step. Keep each channel separate
 // from heals and direct hits, and flush only its own short display interval.
 const ticks=new Map<T,Map<string,{left:number,value:number}>>()
 function release(g:Group){
  g.root.visible=false
  g.blur.enabled=false
  pool.push(g)
 }
 function show(owner:T,tokens:Token[]){
  if(!tokens.length)return
  const queue=queues.get(owner)??[]
  if(queue.length===3)release(queue.pop()!)
  const g=pool.pop()??createGroup(front)
  g.age=g.push=0
  g.offset=g.from=0
  g.out=Infinity
  g.root.visible=true
  g.root.alpha=1
  g.texts.forEach(t=>t.visible=false)
  let row:Text[]=[],width=0,y=0
  function flush(){
   for(const t of row)t.x-=Math.round((width-5)/2)
   row=[];width=0;y+=15
  }
  tokens.forEach(({text,color},i)=>{
   const t=g.texts[i]??=g.root.addChild(new Text({style:{fontFamily:'monospace',fontSize:11,fontWeight:'bold',stroke:{color:0x101523,width:2}}}))
   t.visible=true;t.text=text;t.style.fill=color
   if(width&&width+t.width>145)flush()
   t.position.set(width,y)
   row.push(t)
   width+=Math.ceil(t.width)+5
  })
  flush()
  g.height=y
  g.width=g.root.width
  // Slide the new line in from below while its neighbours make room.
  // Only reserve extra rows immediately when a long hit wraps.
  let floor=g.height-10
  if(queue.length){
   g.from=g.offset=-10
   g.push=125
  }
  for(const old of queue){
   old.out=Math.min(old.out,250)
   old.blur.enabled=true
   old.from=old.offset=Math.max(floor,old.offset)
   old.push=125
   floor=old.offset+old.height
  }
  queue.unshift(g)
  queues.set(owner,queue)
 }
 function feedback(owner:T,message:string,damage=0,channels:Parts={}){
  if(message!=='DOT'){show(owner,hitTokens(message,damage,channels));return}
  if(!damage)return
  const pending=ticks.get(owner)??new Map<string,{left:number,value:number}>()
  const total=Object.values(channels).reduce((a,b)=>a+b,0)
  for(const [key,value] of Object.entries(total?channels:{physical:damage}))if(value>0){
   const tick=pending.get(key)??{left:300,value:0}
   tick.value+=total?damage*value/total:value
   pending.set(key,tick)
  }
  ticks.set(owner,pending)
 }
 function update(ms:number,width:number,ground:number,removed:(owner:T)=>boolean,anchor:(owner:T)=>{x:number,y:number}){
  for(const [owner,pending] of ticks){
   if(removed(owner)){ticks.delete(owner);continue}
   for(const [key,tick] of pending)if((tick.left-=ms)<=0){
    show(owner,hitTokens('DOT',tick.value,{[key]:tick.value}))
    pending.delete(key)
   }
   if(!pending.size)ticks.delete(owner)
  }
  const occupied:{left:number,right:number,top:number,bottom:number}[]=[]
  for(const [owner,queue] of queues){
   if(removed(owner)){queue.forEach(release);queues.delete(owner);continue}
   const {x,y}=anchor(owner)
   let top=-10
   for(let i=0;i<queue.length;){
    const g=queue[i]
    g.age+=ms;g.out-=ms
    if(g.age>=1000||g.out<=0){queue.splice(i,1);release(g);continue}
    g.push=Math.max(0,g.push-ms)
    g.offset=Math.max(top,g.from+(i?12:10)*(1-(g.push/125)**2))
    top=g.offset+g.height
    g.root.alpha=Math.min(1,(1000-g.age)/220,g.out/250)
    i++
   }
   if(!queue.length){queues.delete(owner);continue}
   const half=Math.max(...queue.map(g=>g.width))/2
   const limit=Math.max(0,width/2-half-3)
   const center=Math.round(Math.max(-limit,Math.min(limit,x)))
   const left=center-half,right=center+half
   const ceiling=-ground+top+3
   let base=Math.max(y-6,ceiling)
   // Nearby targets can share a horizontal position. Lift the whole stack
   // above occupied rows so that a hit never changes its horizontal lane.
   for(const box of occupied){
    if(left<box.right&&right>box.left&&base-top<box.bottom&&base-queue[0].offset>box.top)
     base=Math.max(ceiling,box.top+queue[0].offset-3)
   }
   occupied.push({left,right,top:base-top,bottom:base-queue[0].offset})
   occupied.sort((a,b)=>b.bottom-a.bottom)
   for(const g of queue)g.root.position.set(center,Math.round(base-g.offset-g.height))
  }
 }
 function clear(){queues.forEach(q=>q.forEach(release));queues.clear();ticks.clear()}
 return {feedback,update,clear}
}
