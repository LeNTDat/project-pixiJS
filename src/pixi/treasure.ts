export const materialSlots=16
export const stackLimit=99
export const materialNames={
 green_core:'Green Slime Core',blue_core:'Blue Slime Core',red_core:'Red Slime Core',
 yellow_core:'Yellow Slime Core',purple_core:'Purple Slime Core',orange_core:'Orange Slime Core',
 cyan_core:'Cyan Slime Core',white_core:'White Slime Core',pink_core:'Pink Slime Core',
 black_core:'Black Slime Core',goblin_ear:'Goblin Ear',orc_ear:'Orc Ear',
}
export type MaterialId=keyof typeof materialNames
export type MaterialStack={id:MaterialId,count:number}
export type Treasure={copper:number;materials:(MaterialStack|null)[]}
export function wallet(copper:number){
 return {gold:Math.floor(copper/10000),silver:Math.floor(copper/100)%100,copper:copper%100}
}
export function addMaterials(stacks:(MaterialStack|null)[],id:MaterialId,count:number){
 const items=stacks.map(stack=>{
  if(stack?.id!==id)return stack
  const add=Math.min(count,stackLimit-stack.count)
  count-=add
  return {...stack,count:stack.count+add}
 })
 while(count>0&&(items.includes(null)||items.length<materialSlots)){
  const add=Math.min(count,stackLimit)
  const slot=items.indexOf(null)
  items[slot<0?items.length:slot]={id,count:add}
  count-=add
 }
 return {items,left:count}
}
export function restoreTreasure(input:unknown):Treasure{
 const data=input as Partial<Treasure>|null
 const copper=Number.isSafeInteger(data?.copper)&&data!.copper!>=0?data!.copper!:0
 let materials:(MaterialStack|null)[]=[]
 if(Array.isArray(data?.materials)){
  if(data.materials.length<=materialSlots&&data.materials.every(row=>row===null||(row&&Object.hasOwn(materialNames,row.id)&&Number.isSafeInteger(row.count)&&row.count>0&&row.count<=stackLimit)))
   return {copper,materials:Array.from(data.materials,row=>row?{...row}:null)}
  for(const row of data.materials){
   if(row&&Object.hasOwn(materialNames,row.id)&&Number.isSafeInteger(row.count)&&row.count>0){
    materials=addMaterials(materials,row.id,row.count).items
   }
  }
 }
 return {copper,materials}
}

export function moveMaterial(t:Treasure,from:number,to:number){
 const a=t.materials[from],b=t.materials[to]
 if(!a||from===to||![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<materialSlots))return t
 const materials=t.materials.slice()
 while(materials.length<=to)materials.push(null)
 if(a.id===b?.id){
  const n=Math.min(a.count,stackLimit-b.count)
  if(!n)return t
  materials[to]={...b,count:b.count+n}
  materials[from]=n===a.count?null:{...a,count:a.count-n}
 }else{
  materials[from]=b??null
  materials[to]=a
 }
 return {...t,materials}
}
