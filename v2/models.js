'use strict'

// These small models are independent of DOM and of the helper's saved state.
const stories=[
  'Кот ловит мышь в сарае',
  'Сова ловит мышь у реки',
  'Лиса ловит мышь в траве',
  'Кот ловит мышь у дома',
  'Вратарь ловит мяч в прыжке',
  'Вратарь ловит мяч на линии'
]
const storyEnd='.'
function countNext(phrase,width,corpus=stories){
  const words=phrase.trim().split(/\s+/)
  const tail=words.slice(-width)
  const counts=new Map(),matches=[]
  for(const [i,s] of corpus.entries()){
    const seq=[...s.split(' '),storyEnd]
    for(let j=tail.length;j<seq.length;j++){
      if(!tail.every((w,k)=>w===seq[j-tail.length+k]))continue
      const token=seq[j]
      matches.push({i,j,token})
      counts.set(token,(counts.get(token)||0)+1)
    }
  }
  const variants=[...counts].map(([text,count])=>({text,count,p:count/matches.length}))
  return {matches,variants:variants.sort((a,b)=>b.count-a.count),tail}
}
function pickNext(result,random=Math.random()){
  return result.matches[Math.floor(random*result.matches.length)]?.token
}
const cases=[[0,0],[1,0],[0,1],[1,1]]
const singleLeft=[0,1,0,0], exclusive=[0,1,1,0]
const weightsRange=[-2,-1,0,1,2]
function unit(input,weights,threshold=1){
  const parts=input.map((signal,i)=>signal*weights[i])
  const sum=parts.reduce((a,b)=>a+b,0)
  return {parts,sum,on:Number(sum>=threshold)}
}
function fleet(input,weights){
  const left=unit(input,[1,-1])
  const right=unit(input,weights)
  const out=unit([left.on,right.on],[1,1])
  return {left,right,out}
}
function combinations(test){
  return weightsRange.flatMap(a=>weightsRange.map(b=>{
    const output=cases.map(pair=>unit(pair,[a,b]).on)
    return {a,b,output,ok:output.every((v,i)=>v===test[i])}
  }))
}
