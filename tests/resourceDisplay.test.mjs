import test from 'node:test'
import assert from 'node:assert/strict'
import {resourceValue,resourceText,resourceRatio,resourceFontScale} from '../src/components/resourceDisplay.ts'

test('resource labels floor positive amounts, preserve fractions above zero and clamp to displayed capacity',()=>{
 for(const [value,max,expected] of [[98.756,100,'98/100'],[45.999,50,'45/50'],[76.234,100,'76/100'],
  [100,100,'100/100'],[.521,100,'1/100'],[0,100,'0/100'],[-1,100,'0/100'],[150,99.75,'99/99'],
  [.1,.8,'1/1'],[Infinity,100,'0/100'],[20,NaN,'0/0'],[NaN,-5,'0/0']])
  assert.equal(resourceText(value,max,'/'),expected)
 for(const value of [NaN,-Infinity,Infinity,-1])assert.equal(resourceValue(value),0)
})
test('bar ratios use unrounded amounts and font size depends only on capacity',()=>{
 assert.equal(resourceRatio(.521,100),.521/100)
 assert.equal(resourceRatio(98.756,100),98.756/100)
 for(const max of [0,-1,NaN,Infinity])assert.equal(resourceRatio(3,max),0)
 assert.equal(resourceRatio(150,100),1)
 assert.equal(resourceFontScale(99999,13),1)
 assert(resourceFontScale(999999999,13)<1)
})
