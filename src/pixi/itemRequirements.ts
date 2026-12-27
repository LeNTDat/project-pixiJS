import type {Attributes} from './rules.ts'
type Attribute=keyof Attributes
type Rule=readonly [Attribute,number,Attribute?,number?]
export const equipmentRequirements:Readonly<Partial<Record<string,Rule>>>={
 melee_1h:['STR',10,'DEX',8],dagger:['DEX',10,'AGI',10],hammer:['STR',12],
 mace:['STR',12,'DEX',8],axe:['STR',12,'DEX',8],cestus:['STR',10,'AGI',10],
 dual_dagger:['DEX',12,'AGI',12],melee_2h:['STR',16,'DEX',10],
 great_hammer:['STR',18],great_axe:['STR',16,'DEX',10],spear:['STR',10,'DEX',12],
 polearm:['STR',14,'DEX',12],bow:['DEX',12,'AGI',10],crossbow:['DEX',12,'STR',10],
 shuriken:['DEX',10,'AGI',12],wand:['INT',10],staff_1h:['INT',12],staff:['INT',16],
 shield:['STR',10],big_shield:['STR',16],orb:['INT',12],spellbook:['INT',14],
 Head:['CON',10],Chest:['CON',12,'STR',10],Legs:['CON',10,'STR',10],Feet:['CON',10],Hands:['CON',10],
}
export const requirementMaterialBonus:Readonly<Record<string,number>>={Wood:0,Iron:0,Steel:2,Platinum:4,Mithril:6,Orichalcum:8,Adamantite:10}
export function attributeRequirements(base:string,material:string):[Attribute,number][]{
 const rule=equipmentRequirements[base]
 if(!rule)return []
 const [primary,amount,secondary,second]=rule
 return [[primary,amount+(requirementMaterialBonus[material]??0)],...(secondary&&second?[[secondary,second] as [Attribute,number]]:[])]
}
export function missingRequirement(base:string,material:string,natural:Attributes){
 return attributeRequirements(base,material).find(([key,value])=>natural[key]<value)
}
