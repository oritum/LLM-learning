// A patient player who presses things at random passes almost every experiment sooner or later.
// Where only an exact combination counts, the player gets the solution instead.
// The summary below an experiment gives the answer away, so it must stay hidden until then.
import {test,expect,islands} from './setup.mjs'

const solutions={
  'safety/1':'hide0 hide1 hide4 hide5 send next1',
  'safety/4':'help0 help1 help3 check case1 check case2 help0 help1 help2 help3 check owner1',
  'senses/4':'job11 job22 run boss0'
}

function play([island,solutions]){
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
    const solution=solutions[name]?.split(' ')
    let early=false
    for(let i=0;i<(solution?1:TRIES)&&!passed();i++){
      state[island]=fresh()[island]
      drawWorld(island,step,'basic')
      for(let n=0;n<=CLICKS&&!passed();n++){
        early||=!summary().hidden
        const list=controls(),target=solution?list.find(b=>solution[n]&&b.dataset.do===solution[n]):list[Math.floor(random()*list.length)]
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
  expect(await page.evaluate(play,[island,solutions])).toEqual([])
})
