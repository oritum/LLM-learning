// A patient player who presses things at random passes every experiment sooner or later.
// The summary below an experiment gives the answer away, so it must stay hidden until then.
import {test,expect,islands} from './setup.mjs'

function play(island){
  const TRIES=200,CLICKS=60,problems=[]
  let seed=1
  const random=()=>{
    seed=(seed*1664525+1013904223)>>>0
    return seed/4294967296
  }
  // Some experiments draw lots themselves. The same draw every time keeps the test repeatable.
  Math.random=random
  const summary=()=>document.querySelector('.lesson-after')
  const controls=()=>[...document.querySelectorAll('.workspace button[data-do]:not(:disabled),.workspace input[type=range]')]
  for(let step=0;step<worlds[island].steps;step++){
    const name=`${island}/${step+1}`
    const passed=()=>state[island].done.includes(step)
    let early=false
    for(let i=0;i<TRIES&&!passed();i++){
      state[island]=fresh()[island]
      drawWorld(island,step,'basic')
      for(let n=0;n<=CLICKS&&!passed();n++){
        early||=!summary().hidden
        const list=controls(),target=list[Math.floor(random()*list.length)]
        if(!target)break
        if(target.type==='range'){
          target.value=+target.min+Math.floor(random()*(target.max-target.min+1))
          target.dispatchEvent(new Event('input',{bubbles:true}))
        }else target.click()
      }
    }
    if(!passed()){
      problems.push(`${name}: не пройден`)
      continue
    }
    if(early)problems.push(`${name}: вывод виден до прохождения`)
    if(!summary().checkVisibility()||!summary().textContent.trim())problems.push(`${name}: нет вывода после прохождения`)
    drawWorld(island,step,'basic')
    if(summary().hidden)problems.push(`${name}: вывода нет при новом открытии`)
  }
  for(const depth of ['inside','practice']){
    drawWorld(island,0,depth)
    if(summary())problems.push(`${island}, ${depth}: на дополнительном уровне вывода быть не должно`)
  }
  return problems
}

for(const island of islands)test(`${island}: все опыты проходятся, вывод появляется только после прохождения`,async({page})=>{
  await page.goto('')
  expect(await page.evaluate(play,island)).toEqual([])
})
