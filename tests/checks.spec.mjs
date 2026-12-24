// Checks after an island: fresh numbers every time, and only the first answer counts.
import {test,expect,visit,stored} from './setup.mjs'

const tested=['intro','words','tokens']
// The tasks of the round on the screen, with the answers the page itself expects.
async function current(page,key){
  await page.waitForSelector('.check-ask')
  return page.evaluate(key=>checks.tasks(key,state[key].check.seed),key)
}
async function answer(page,task,right=true){
  if(task.options)await page.locator('.check .choice').nth(right?task.answer:(task.answer+1)%task.options.length).click()
  else{
    await page.fill('.check-form input',String(right?task.answer:task.answer+1))
    await page.keyboard.press('Enter')
  }
  // The first answer is final.
  await expect(page.locator('.check .feedback')).toBeVisible()
  await expect(page.locator('.check :is(.choice,input):enabled')).toHaveCount(0)
}

// Solves a task again from what the learner reads, without looking at the answer. Runs on the page.
function solve({text,show,ask,options}){
  const board=document.createElement('div')
  board.innerHTML=show||''
  // Everything on the board is a name with a value: a story and its copies, a field of a ticket, a piece and its number.
  const pairs=(selector,root=board)=>[...root.querySelectorAll(selector)].map(item=>[item.firstChild.textContent,item.lastChild.textContent.replace(/^[№×] /,'')])
  const rows=pairs('.check-lines li').map(([line,count])=>[line,Number(count)])
  const total=rows=>rows.reduce((sum,row)=>sum+row[1],0)
  function leader(rows){
    const [first,second]=rows.toSorted((a,b)=>b[1]-a[1])
    return first[1]===second[1]?'Шансы равны':first[0]
  }
  const pieces=pairs('.lng-tile')
  const glue=ids=>ids.split(', ').map(id=>pieces.find(piece=>piece[1]===id)[0]).join('').replaceAll('␣',' ')
  // A question with several fitting options has no answer.
  const only=list=>list.length===1?list[0]:'подходит вариантов: '+list.length
  const kinds=[
    [/в слове «(.+?)» букв «(.)»/,(word,letter)=>word.split(letter).length-1],
    [/(отходит катер|катер придёт|какому причалу)/,question=>{
      const field={'отходит катер':'Отправление','катер придёт':'Прибытие','какому причалу':'Причал'}[question]
      const value=Object.fromEntries(pairs('.check-ticket span'))[field]
      return value==='—'?'На билете этого нет':value
    }],
    [/четыре просьбы.+(без проверки|сверить с источником)/,question=>
      only(options.filter(text=>/^(Имя|Две строчки|Название|Девиз|Кличка|Начало сказки)/.test(text)===(question==='без проверки')))],
    [/одну из (\d+) строк.+слова «(.+?)» в процентах/,(all,word)=>
      Number(all)===total(rows)?100*total(rows.filter(([line])=>line.endsWith(' '+word)))/all:'строк на полке '+total(rows)],
    [/два последних слова, «(.+?)»/,begin=>
      leader(rows.filter(([line])=>line.toLowerCase().startsWith(begin+' ')).map(([line,count])=>[line.split(' ')[2],count]))],
    [/закончит фразу «(.+?)…»/,begin=>{
      const next=words=>leader(rows.filter(([line])=>line.startsWith(words+' → ')).map(([line,count])=>[line.split(' → ')[1],count]))
      const word=next(begin)
      return word+' '+next(begin.split(' ')[1]+' '+word)
    }],
    [/(три прогноза)/,()=>{
      const [most,...rest]=options.map(text=>[text,...text.match(/\d+/g).map(Number)]).sort((a,b)=>b[2]-a[2])
      return rest.every(([,hits,all])=>most[2]>all&&(all<3||most[1]/most[2]>=hits/all))?most[0]:'спорный выбор'
    }],
    [/Пришло ([\d, ]+)\./,ids=>glue(ids)],
    [/разбирает слово «(.+?)»/,word=>{
      let count=0
      for(const known=pieces.map(piece=>piece[0]);word;count++)
        word=word.slice(Math.max(1,...known.filter(piece=>word.startsWith(piece)).map(piece=>piece.length)))
      return count
    }],
    [/номера дадут «(.+?)»\?/,phrase=>only(options.filter(ids=>glue(ids)===phrase))],
    [/делят строку «(.+?)».+не больше (\d+) токенов/,(phrase,limit)=>{
      const split=[...board.querySelectorAll('.check-split')].map(part=>pairs('.lng-tile',part).map(piece=>piece[0]))
      if(split.some(list=>list.join('').replaceAll('␣',' ')!==phrase))return 'словарь даёт другую строку'
      const [a,b]=split.map(list=>list.length<=limit)
      return a&&b?'Оба':a?'Только А':b?'Только Б':'Ни один'
    }]
  ]
  const fits=kinds.map(([pattern,find])=>[pattern.exec(text+' '+ask),find]).filter(([match])=>match)
  return fits.length===1?fits[0][1](...fits[0][0].slice(1)):'неизвестное задание'
}

test('у каждого задания один верный ответ, и он следует из условия',async({page})=>{
  await page.goto('')
  await page.addScriptTag({content:solve.toString()})
  const problems=await page.evaluate(tested=>{
    const problems=[]
    for(const key of tested)for(let seed=0;seed<600;seed++){
      const list=checks.tasks(key,seed),name=`${key}, ${seed}`
      if(list.length!==checks.size||new Set(list.map(task=>task.ask+task.part)).size!==checks.size)problems.push(`${name}: задания повторяются`)
      for(const task of list){
        const {options,answer,part,text,ask,why}=task,given=options?options[answer]:answer,found=solve(task)
        if(found!==given)problems.push(`${name}: ${text} ${ask} Ответ страницы ${given}, по условию ${found}`)
        if(options&&(new Set(options).size!==options.length||options.length<3))problems.push(`${name}: варианты ${options}`)
        if(!theory[key].parts[part-1])problems.push(`${name}: нет раздела ${part}`)
        if(/undefined|NaN|null/.test([text,ask,why,options].join()))problems.push(`${name}: ${text} ${why}`)
      }
      if(JSON.stringify(list)!==JSON.stringify(checks.tasks(key,seed)))problems.push(`${name}: после перезагрузки задания другие`)
    }
    return problems.slice(0,10)
  },tested)
  expect(problems).toEqual([])
})

test('засчитывается первый ответ, а ошибка ведёт к разделу и обратно',async({page})=>{
  await page.goto('#words/check')
  const tasks=await current(page,'words')
  await answer(page,tasks[0],false)
  await expect(page.locator('.check .feedback')).toContainText('Верный ответ')
  await page.click('.check-again a')
  await expect(page.locator('.book-part h2').nth(tasks[0].part-1)).toBeInViewport()
  await page.click('.book-back')
  await expect(page.locator('.check .feedback')).toContainText('Верный ответ')
  for(const task of tasks.slice(1)){
    await page.click('.advance')
    await answer(page,task)
    await expect(page.locator('.check .feedback.good')).toBeVisible()
  }
  await page.click('.advance')
  await expect(page.locator('.check-score b')).toHaveText('Верно 2 из 3')
  await expect(page.locator('.check-list .miss a')).toHaveCount(1)
})

test('перезагрузка сохраняет задания, а новые числа не портят лучший результат',async({page})=>{
  await page.goto('#intro/check')
  const tasks=await current(page,'intro')
  await answer(page,tasks[0])
  await page.reload()
  expect(await current(page,'intro')).toEqual(tasks)
  await expect(page.locator('.check .feedback.good')).toBeVisible()
  for(const task of tasks.slice(1)){
    await page.click('.advance')
    await answer(page,task)
  }
  await page.click('.advance')
  await expect(page.locator('.check-score b')).toHaveText('Верно 3 из 3')
  await page.click('.advance')
  expect(await current(page,'intro')).not.toEqual(tasks)
  for(const task of await current(page,'intro')){
    await answer(page,task,false)
    await page.click('.advance')
  }
  await expect(page.locator('.check-score')).toContainText('Лучший результат 3 из 3')
  expect((await stored(page)).intro.check.best).toBe(3)
})

test('пустой ответ не засчитывается, а проценты можно писать со знаком',async({page})=>{
  await page.goto('#words/check')
  // Find a seed that starts with the task about percent.
  await page.evaluate(()=>{
    let seed=0
    while(checks.tasks('words',seed)[0].unit!=='%')seed++
    Object.assign(state.words.check,{seed,answers:[],at:0})
    save()
  })
  await page.reload()
  const [task]=await current(page,'words')
  await page.click('.check-form button')
  await expect(page.locator('.check-note')).toContainText('целым числом')
  await page.fill('.check-form input',task.answer+' %')
  await page.click('.check-form button')
  await expect(page.locator('.check .feedback.good')).toBeVisible()
})

test('в двух вкладках ответы свои, а лучший результат общий',async({context})=>{
  const [a,b]=await Promise.all([context.newPage(),context.newPage()])
  for(const page of [a,b])await page.goto('#words/check')
  for(const task of await current(a,'words')){
    await answer(a,task)
    await a.click('.advance')
  }
  await expect.poll(()=>b.evaluate(()=>state.words.check.best)).toBe(3)
  await expect(b.locator('.check .step-top')).toContainText('Задание 1 из 3')
  await answer(b,(await current(b,'words'))[0],false)
  expect((await stored(b)).words.check).toMatchObject({best:3,answers:[expect.any(Number)]})
})

test.describe('после опытов',()=>{
  test.use({saved:{'llmlab.progress.2':{tokens:{at:3,done:[0,1,2,3]}}}})
  test('остров приглашает на проверку и показывает её итог',async({page})=>{
    await page.goto('#tokens/4')
    await page.click('.advance')
    for(const task of await current(page,'tokens')){
      await answer(page,task)
      await page.click('.advance')
    }
    await visit(page,'#map/1')
    await expect(page.locator('.destination.tokens')).toContainText('Проверено 3/3')
    expect((await stored(page)).tokens.done).toEqual([0,1,2,3])
  })
})
