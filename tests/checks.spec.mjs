// Checks after an island: fresh numbers every time, and only the first answer counts.
import {test,expect,visit,stored} from './setup.mjs'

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
  const listed=pairs('.check-lines li'),rows=listed.map(([line,count])=>[line,Number(count)])
  const cells=[...board.querySelectorAll('tr')].map(row=>[...row.cells].map(cell=>cell.textContent))
  const number=text=>parseInt(text.replace('−','-'))
  // The neuron passes 1 when the sum reaches the threshold.
  const neuron=(inputs,weights,level=1)=>Number(inputs.reduce((sum,input,i)=>sum+input*weights[i],0)>=level)
  const total=rows=>rows.reduce((sum,row)=>sum+row[1],0)
  function leader(rows){
    const [first,second]=rows.toSorted((a,b)=>b[1]-a[1])
    return first[1]===second[1]?'Шансы равны':first[0]
  }
  const pieces=pairs('.lng-tile'),texts=pairs('.check-notes li'),shares=listed.map(([name,share])=>[name,parseInt(share)])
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
    }],
    [/Где на карте .+\[(\d), (\d)\]/,(x,y)=>board.querySelectorAll('.lng-grid>span')[(3-y)*3+Number(x)-1].textContent],
    [/похожую на «.+» \[(\d), (\d)\]/,(...goal)=>{
      const [near,next]=listed.map(([name,point])=>[name.slice(1,-1),Math.hypot(...point.match(/\d/g).map((n,i)=>n-goal[i]))]).sort((a,b)=>a[1]-b[1])
      return near[1]<next[1]?near[0]:'две песни одинаково близко'
    }],
    [/(различить эти две лодки)/,()=>{
      const [,speed,seats,...news]=cells
      const twins=[[1,2],[1,3],[2,3]].filter(([a,b])=>speed[a]===speed[b]&&seats[a]===seats[b])
      return twins.length===1?only(news.filter(row=>row[twins[0][0]]!==row[twins[0][1]]).map(row=>row[0])):'одинаковых пар: '+twins.length
    }],
    [/вектор \[(\d), \d\]\. Первое число за (.+?), второе за (.+?)\..+станет (первое|второе)/,(start,first,second,asked)=>{
      const meanings={еду:'суп грядка салат',оружие:'стрела мишень тетива',воду:'капает раковина кухня',стройку:'груз бетон этаж',зверька:'нора сыр хвост',компьютер:'экран курсор клавиатура',
        волосы:'лента причёска бант',берег:'песок залив прилив',дерево:'ветка берёза осень',бумагу:'тетрадь принтер карандаш',луну:'небо ночь звёзды',календарь:'январь неделя отпуск'}
      const [a,b]=[first,second].map(side=>pieces.filter(([hint])=>meanings[side].split(' ').includes(hint)).length)
      return a+b===pieces.length?Number(start)+(asked==='первое'?a-b:b-a):'непонятная подсказка'
    }],
    [/(Какую сумму получит нейрон)/,()=>cells[1].slice(1).reduce((sum,input,i)=>sum+input*number(cells[2][i+1]),0)],
    [/Левый вес (\d), свет горит при сумме от (\d)\.(?: Правый вес был (\S+),)?.+свет (загорится|погаснет)/,(left,level,start,goal)=>{
      const up=goal==='загорится'
      let weight=up?number(start):0
      while(neuron([1,1],[Number(left),weight],level)!==Number(up))weight+=up?1:-1
      return String(weight).replace('-','−')
    }],
    [/ровно один\..+левый вес (\S+), правый (\S+), свет горит при сумме от (\d)/,(a,b,level)=>
      only([['Ни одного',0,0],['Только слева',1,0],['Только справа',0,1],['Оба',1,1]].filter(([,...ships])=>neuron(ships,[number(a),number(b)],level)!==Number(ships[0]!==ships[1])).map(row=>row[0]))],
    [/(Что передадут дальше А и Б)/,()=>[2,3].map(row=>neuron(cells[1].slice(1),cells[row].slice(1).map(number))).join(' и ')],
    [/К кому относится «(она?)»/,word=>{
      const fits=options.filter(name=>!name.includes(' ')&&name.endsWith('а')===(word==='она'))
      return board.querySelector('mark').textContent.toLowerCase()!==word?'другое слово в записи':fits.length===1?fits[0]:'По тексту не понять'
    }],
    [/не отличит от «(.+?)»/,way=>{
      const stops=way=>way.split(' → ').sort().join()
      return only(options.filter(other=>other!==way&&stops(other)===stops(way)))
    }],
    [/долю получит слово «(.+?)»/,word=>100*rows.find(row=>row[0]===word)[1]/total(rows)],
    [/лучше передаст, (откуда|мимо чего|куда|когда|что|кому|кто|где|кого) /,question=>{
      const told={откуда:['из порта'],'мимо чего':['мимо маяка'],куда:['к острову'],когда:['утром','вечером'],что:['письмо','суп'],кому:['другу'],кто:['повар'],где:['на кухне','у причала'],кого:['гостей']}[question]
      if([1,2,3].some(head=>cells.slice(1).reduce((sum,row)=>sum+number(row[head]),0)!==100))return 'доли не дают 100 %'
      const [,...shares]=cells.find(row=>told.includes(row[0])).map(number),most=Math.max(...shares)
      return only(['Голова А','Голова Б','Голова В'].filter((_,i)=>shares[i]===most))
    }],
    [/Внимание (работает|отключено).+узнает место (\d)/,(state,place)=>state==='работает'?Number(place):1],
    [/шанс (\S+), а в образце (.+), то есть цель (\d)\. Вес .+ сейчас (\S+), шаг обучения 1/,(chance,sample,goal,weight)=>{
      if(/самолёт|обычное|не было/.test(sample)===(goal==='1'))return 'цель не та'
      const tenths=text=>Math.round(10*text.replace('−','-').replace(',','.')),after=tenths(weight)+10*goal-tenths(chance)
      return String(after/10).replace('-','−').replace('.',',')
    }],
    [/и (\d+) из (\d+) отложенных.+Какой точности ждать/,(solved,held)=>100*solved/held],
    [/(После скольких шагов лучше остановиться)/,()=>{
      const [best,next]=cells.slice(1).map(row=>[number(row[2]),row[0].split(' ')[0]]).sort((a,b)=>a[0]-b[0])
      return best[0]<next[0]?best[1]:'два одинаковых минимума'
    }],
    [/(Чему учит такой пример)/,()=>{
      const labels=texts.map(row=>row[0])
      return labels.includes('Человек выбрал')?'Выбирать удачный ответ':labels.includes('Просьба')?'Выполнять просьбы':'Продолжать текст'
    }],
    [/(Сколько раз изменились веса)/,()=>total(rows.filter(([name])=>/^(Обучение|Дообучение)/.test(name)))],
    [/за «(.+?)», второе за «(.+?)»\..+Какую оценку получит «(.+?)»/,(first,second,asked)=>{
      const sums=[0,1].map(i=>listed.reduce((sum,[,pair])=>sum+Number(pair.match(/\d/g)[i]),0))
      const [a,b]=asked===first?sums:asked===second?sums.reverse():[NaN]
      return Math.max(0,a-b)
    }],
    [/В запросе (\d+) токен.+выбирает (третий|четвёртый|пятый|шестой|седьмой) токен ответа/,(request,which)=>Number(request)+['третий','четвёртый','пятый','шестой','седьмой'].indexOf(which)+2],
    [/Случайная точка попала на (\d+)/,point=>{
      if(total(shares)!==100)return 'шансы не дают 100 %'
      let end=0
      return shares.find(([,share])=>(end+=share)>point)[0]
    }],
    [/В каком столбце температура (выше|ниже) всего/,asked=>{
      if([1,2,3].some(column=>cells.slice(1).reduce((sum,row)=>sum+number(row[column]),0)!==100))return 'шансы не дают 100 %'
      // The hotter the choice, the smaller the share of the leader.
      const tops=[1,2,3].map(column=>Math.max(...cells.slice(1).map(row=>number(row[column])))),wanted=Math[asked==='выше'?'min':'max'](...tops)
      return only(['Столбец А','Столбец Б','Столбец В'].filter((_,i)=>tops[i]===wanted))
    }],
    [/вмещает (\d+) токенов\. Инструкция занимает (\d+), вопрос (\d+), на ответ нужно (\d+)/,(size,...parts)=>parts.reduce((left,part)=>left-part,Number(size))],
    [/Какую деталь (билет опровергает|по билету не проверить)/,asked=>{
      const ticket=Object.fromEntries(pairs('.check-ticket span'))
      return only(options.filter(claim=>{
        const [,name,value]=/^(\S+) (.+)$/.exec(claim)
        return asked==='билет опровергает'?name in ticket&&ticket[name]!==value:!(name in ticket)
      }))
    }],
    [/передаёт модели только (три|четыре) последних сообщения/,count=>only(options.filter(option=>texts.findIndex(row=>row[1]===option)<texts.length-(count==='три'?3:4)))],
    [/ты едешь рейсом (К-\d)\..+(Куда идти)/,flight=>{
      const own=texts.filter(([label,text])=>label.startsWith('Объявление порта')&&text.startsWith(`Рейс ${flight},`)).map(([label,text])=>[parseInt(label.split(', ')[1]),text.split(' ').at(-1)]).sort((a,b)=>b[0]-a[0])
      return own[0][0]>own[1][0]?'К причалу '+own[0][1]:'Сначала уточнить в порту'
    }],
    [/^(?:В автобусе|В коробку входит|Билет стоит|На одну полку нужно) (\d+) .+? (\d+)\. Луми разделил и ответил: \d+\. Сколько (автобусов|коробок|билетов|полок)/,(each,all,what)=>
      Math[['автобусов','коробок'].includes(what)?'ceil':'floor'](all/each)],
    [/^Сегодня \d+ (\S+)\. Луми нашёл в библиотеке.+До скольких открыт[ао]? (\S+)\?/,(month,place)=>{
      const name={мая:'май',июня:'июнь',июля:'июль',августа:'август',сентября:'сентябрь'}[month]
      return only(texts.filter(([title])=>title.toLowerCase()===`${place}, ${name}`).map(row=>row[1].split(' до ')[1]))
    }],
    [/^Сегодня (\S+)\. Из страницы.+до скольких открыт[ао]? (\S+)\?/,(day,place)=>{
      const often={пятница:'По пятницам',суббота:'По субботам',воскресенье:'По воскресеньям',понедельник:'По понедельникам'}[day]
      const at=texts.findIndex(row=>row[1].toLowerCase().startsWith(place+' открыт'))
      return texts[at+1]?.[1].startsWith(often)?`Строки ${at+1} и ${at+2}`:'исключение не рядом'
    }],
    [/лучшей записи о рейсе (К-\d)/,flight=>Math.max(...cells.filter(row=>row[1]===flight).map(row=>number(row[2])+number(row[3])))],
    [/(Какой вывод она подтверждает)/,()=>{
      const line=board.textContent,clock=(time,minus)=>{const [h,m]=time.split(':').map(Number),all=h*60+m-minus;return Math.floor(all/60)+':'+String(all%60).padStart(2,'0')}
      const facts=[[/Вход на маяк до (\d+):00/,hour=>`В ${hour}:30 на маяк уже не пустят`],[/Детям до (\d) лет/,age=>age>3&&'Трёхлетнему ребёнку билет не нужен'],[/не тяжелее (\d+) кг/,limit=>`Чемодан в ${Number(limit)+5} кг не примут`],
        [/По средам/,()=>'В среду билет обойдётся дешевле'],[/(К-\d) отходит в (\S+), посадку закрывают за (\d+) минут/,(flight,start,early)=>`После ${clock(start,early)} на ${flight} не сесть`]]
      const [match,follows]=facts.map(([pattern,follows])=>[pattern.exec(line),follows]).find(([match])=>match)
      return only(options.filter(option=>option===follows(...match.slice(1))))
    }],
    [/(Чем закончилось дело)/,()=>{
      const reply=texts[2][1],done=/создана|выпущен|ваш$/.test(reply)
      return reply.startsWith('Связь прервалась')?'Пока неизвестно':only(options.filter(option=>option!=='Пока неизвестно'&&/ не /.test(option)!==done))
    }],
    [/Какая из них (инструкция|описывает только эту поездку)/,asked=>only(options.filter(line=>/^(Если|Перед|Отвечай|Цену|При) /.test(line)===(asked==='инструкция')))],
    [/известно только одно: (.+?)\. .+сработает (первым|вторым|третьим)/,(known,which)=>{
      let have=known.replace(/ия$/,'ию'),tool
      for(let step=0;step<=['первым','вторым','третьим'].indexOf(which);step++)[tool,,have]=cells.find(row=>row[1]===have)
      return tool
    }],
    [/Вызов «(.+?)» можно начать только после вызова «(.+?)»\. «(.+?)» ни от кого/,(then,first,free)=>{
      const time=name=>shares.find(row=>row[0]===name)[1]
      return Math.max(time(free),time(first)+time(then))
    }],
    [/не дороже (\d+) монет.+(Какой вариант)/,limit=>only(cells.filter(([,day,sky,price])=>['суббота','воскресенье'].includes(day)&&sky!=='дождь'&&number(price)<=limit).map(row=>'Вариант '+row[0]))],
    [/(Сколько монет останется)/,()=>{
      const say=label=>texts.find(row=>row[0]===label)[1],price=label=>Number(/\d+/.exec(say(label)))
      const [,people,budget]=/Нас (\S+), на всю поездку есть (\d+)/.exec(say('Ты'))
      return budget-(price('Расписание на сегодня')+price('Маяк, тариф этого года'))*{двое:2,трое:3,четверо:4}[people]
    }],
    [/(Перед записью Луми ещё раз сверил)/,()=>cells.slice(1).every(row=>row[1]===row[2])?'Создать запись':'Снова спросить человека'],
    [/(Что модели придётся додумать)/,()=>{
      const line=board.textContent
      return only([['Кому писать',/Напиши (?!приглашение)/],['Куда зовут',/приглашение (на|в) /],['Когда начало',/\d+:00/],['Где встреча',/встречаемся/i]].filter(([,told])=>!told.test(line)).map(row=>row[0]))
    }],
    [/Как он подпишет «(\S+), (\S+), (\d)»/,(...thing)=>{
      // The pattern of an example: its words and number become slots, and the case of the word is kept.
      const learned=texts.map(([plain,label])=>{
        const [name,colour,digit]=plain.split(', '),loud=label.includes(name.toUpperCase())
        return JSON.stringify([loud,label.replace(loud?name.toUpperCase():name,'<name>').replace(colour,'<colour>').replace(digit,'<digit>')])
      })
      const [loud,shape]=JSON.parse(learned[0])
      return learned[0]===learned[1]?shape.replace('<name>',loud?thing[0].toUpperCase():thing[0]).replace('<colour>',thing[1]).replace('<digit>',thing[2]):'примеры не похожи'
    }],
    [/(В скольких строках будет «не указано»)/,()=>{
      const told={день:/Пройдёт в/,время:/Начало в/,место:/Сцена/,цена:/Билет стоит/,длительность:/Идёт/,возраст:/Пускают с/},[[,notice],[,card]]=texts
      return card.toLowerCase().split(', ').filter(field=>!told[field].test(notice)).length
    }],
    [/(Какое замечание написать)/,()=>{
      const [day,time,place]=texts[0][1].toLowerCase().split(', '),reply=texts[1][1]
      const wrong=[['День: '+day,day.replace(/а$/,'у')],['Время: '+time,time],['Место: '+place,place]].filter(([,words])=>!reply.includes(words)).map(row=>row[0]+'. Остальное оставь')
      return only(wrong)
    }],
    [/(Сколько деталей заменить пометками)/,()=>texts.filter(row=>/^(Фамилия|Живу на|Телефон|Код из СМС|Родилась) /.test(row[1])).length],
    [/^Помощник только (.+?)\. .+Какие права/,job=>only(options.filter(option=>option==={'узнаёт время катеров':'Читать расписание','напоминает о встречах':'Читать календарь','подсказывает погоду':'Читать прогноз','ищет письма из порта':'Читать почту'}[job]))],
    [/(Как проверить его надёжнее всего)/,()=>only(options.filter(option=>/прежний номер|приложение .+ самому|с её сайта|других источниках/.test(option)))],
    [/чат может (.+?)\. Остальное делай сам\. Аня попросила чат (.+?)\. Что нарушило/,(allowed,used)=>{
      const [can,did]=[allowed,used].map(list=>list.split(/, | и /)),bad=only(did.filter(deed=>!can.includes(deed)))
      return bad[0].toUpperCase()+bad.slice(1)
    }],
    [/мест для пассажиров (\d+), путь до острова в одну сторону (\d+) минут\. Пассажиров на берегу (\d+)/,(seats,minutes,people)=>{
      let time=0
      for(let left=people-seats;left>0;left-=seats)time+=2*minutes
      return time+Number(minutes)
    }],
    [/в ширину: (\d+)\..+после обрезки занимает (половину|треть|четверть)/,(all,share)=>all/{половину:2,треть:3,четверть:4}[share]],
    [/«…\u2060надцать (\S+)»/,word=>{
      const minutes={десять:10,двадцать:20,тридцать:30,сорок:40,пятьдесят:50}[word]
      const fits=listed.map(row=>row[1]).filter(time=>{const [h,m]=time.split(':').map(Number);return h>10&&h<20&&m===minutes})
      return fits.length===1?fits[0]:'Нужно переспросить'
    }],
    [/Нужно не меньше (\d+) верных/,need=>{
      const [best,next]=cells.slice(1).filter(row=>number(row[1])>=need).sort((a,b)=>a[2]-b[2])
      return best[2]===next?.[2]?'две одинаковые цены':'Модель '+best[0]
    }]
  ]
  const fits=kinds.map(([pattern,find])=>[pattern.exec(text+' '+ask),find]).filter(([match])=>match)
  return fits.length===1?fits[0][1](...fits[0][0].slice(1)):'неизвестное задание'
}

test('у каждого задания один верный ответ, и он следует из условия',async({page})=>{
  await page.goto('')
  await page.addScriptTag({content:solve.toString()})
  const problems=await page.evaluate(()=>{
    const problems=[]
    for(const key of keys.filter(checks.has))for(let seed=0;seed<600;seed++){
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
  })
  expect(problems).toEqual([])
})

test.describe('узкий телефон',()=>{
  test.use({viewport:{width:320,height:640}})
  test('задания помещаются на экране до ответа и после',async({page})=>{
    await page.goto('#intro/check')
    const wide=await page.evaluate(()=>{
      const wide=[],inside=box=>box.scrollWidth<=box.clientWidth
      for(const key of keys.filter(checks.has))for(let seed=0;seed<60;seed++)for(const answers of [[],[0]]){
        Object.assign(state[key].check,{seed,answers,at:0})
        drawCheck(key)
        const boxes=[document.documentElement,...document.querySelectorAll('.check :is(.board,.choice,.check-table,.feedback)')]
        if(!boxes.every(inside))wide.push(`${key}, ${seed}, ответов ${answers.length}: ${document.querySelector('.check-ask').textContent}`)
      }
      return wide.slice(0,10)
    })
    expect(wide).toEqual([])
  })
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
