import {Graphics} from 'pixi.js'

// Five-bit scanlines, top to bottom. Keep the plate on integer source pixels.
const letters:Record<string,number[]>={
 C:[14,17,16,16,16,17,14],N:[17,25,25,21,19,19,17],S:[15,16,16,14,1,1,30],
 a:[0,0,14,1,15,17,15],b:[16,16,30,17,17,17,30],c:[0,0,15,16,16,16,15],
 d:[1,1,15,17,17,17,15],e:[0,0,14,17,31,16,15],g:[0,0,15,17,15,1,14],
 h:[16,16,30,17,17,17,17],i:[4,0,12,4,4,4,14],k:[16,16,18,20,24,20,18],
 l:[12,4,4,4,4,4,14],m:[0,0,26,21,21,21,17],n:[0,0,30,17,17,17,17],
 o:[0,0,14,17,17,17,14],s:[0,0,15,16,14,1,30],t:[8,8,30,8,8,8,6],
 u:[0,0,17,17,17,17,15],w:[0,0,17,17,21,21,10],
}
export function actionNotice(){
 const label=new Graphics()
 let last=''
 function paint(text:string,color:number){
  if(last===text)return
  last=text
  const x=-Math.floor(text.length*3)
  label.clear().rect(x-4,-11,text.length*6+7,14).fill({color:0x101523,alpha:.9})
  for(let i=0;i<text.length;i++){
   letters[text[i]]?.forEach((mask,row)=>{
    for(let bit=0;bit<5;bit++)if(mask&(16>>bit))label.rect(x+i*6+bit,row-8,1,1)
   })
  }
  label.fill(color)
 }
 return {label,paint}
}
