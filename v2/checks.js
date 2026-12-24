'use strict'

// Three tasks with fresh numbers after an island. The seed repeats them after a reload.
// A task without options expects a number. Otherwise the answer is the index of an option.
const checks=(()=>{
  function chance(seed){
    let a=seed>>>0
    const next=()=>{
      a=(a+0x6D2B79F5)>>>0
      let t=Math.imul(a^a>>>15,a|1)
      t^=t+Math.imul(t^t>>>7,t|61)
      return ((t^t>>>14)>>>0)/4294967296
    }
    const int=(from,to)=>from+Math.floor(next()*(to-from+1))
    const pick=list=>list[int(0,list.length-1)]
    function shuffle(list){
      const result=list.slice()
      for(let i=result.length-1;i>0;i--){
        const j=int(0,i)
        ;[result[i],result[j]]=[result[j],result[i]]
      }
      return result
    }
    // Two different whole numbers from one range.
    function pair(from,to){
      const first=int(from,to),second=int(from,to-1)
      return [first,second<first?second:second+1]
    }
    return {int,pick,shuffle,pair,coin:(share=.5)=>next()<share}
  }
  function options(r,right,wrong){
    const list=r.shuffle([right,...[...new Set(wrong)].filter(text=>text!==right).slice(0,3)])
    return {options:list,answer:list.indexOf(right)}
  }
  const clock=minutes=>Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')
  const listed=items=>items.length<2?String(items[0]):items.slice(0,-1).join(', ')+' и '+items.at(-1)
  const capital=text=>text[0].toUpperCase()+text.slice(1)
  const facts=rows=>`<ul class="check-lines">${rows.map(([name,value])=>`<li><span>${name}</span><b>${value}</b></li>`).join('')}</ul>`
  const lines=rows=>facts(rows.map(([text,count])=>[text,'× '+count]))
  // A label with a longer text under it, or next to it in a chat.
  const notes=(rows,chat='')=>`<ul class="check-notes${chat}">${rows.map(([label,text])=>`<li><small>${label}</small><span>${text}</span></li>`).join('')}</ul>`
  const table=(head,rows)=>`<div class="check-table"><table><thead><tr><td></td>${head.map(name=>`<th scope="col">${name}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([name,...cells])=>`<tr><th scope="row">${name}</th>${cells.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  // A number up to 20 with the matching form of the word.
  const counted=(n,one,few,many)=>`${n} ${n===1?one:n<5?few:many}`
  const spaced=text=>text.replaceAll('␣',' ')
  const tile=(text,id)=>`<span class="lng-tile"><b>${text}</b>${id===undefined?'':`<small>№ ${id}</small>`}</span>`
  const tiles=content=>`<div class="lng-ribbon">${content}</div>`

  // Prologue
  function letters(r){
    const word=r.pick(['караван','колокол','барабан','молоко','водопровод','паруса','ананас','сковорода','капитан','телескоп','пароход','водоворот'])
    const letter=r.pick([...new Set(word)].filter(ch=>word.split(ch).length>2))
    const places=[...word].flatMap((ch,i)=>ch===letter?[i+1]:[])
    const claim=places.length+r.pick([-1,0,1])
    return {part:2,answer:places.length,
      text:`Луми говорит, что в слове «${word}» букв «${letter}» ${claim}. Проверь его.`,ask:`Сколько букв «${letter}» в этом слове?`,
      why:`Буква «${letter}» стоит на местах ${listed(places)}. Всего ${places.length}. Луми ${claim===places.length?'был прав, но без проверки этого не узнать':'ошибся, хотя ответил уверенно'}.`}
  }
  function ticket(r){
    const start=r.int(8,17)*60+5*r.int(0,11),end=start+5*r.int(6,16),flight=r.int(3,9)
    const names=['Отправление','Прибытие','Причал'],values=[clock(start),clock(end),String(r.pair(2,9).find(n=>n!==flight))]
    const asked=r.int(0,2),gap=r.coin()?asked:(asked+r.int(1,2))%3
    const none='На билете этого нет',other=1-asked
    const near=asked===2?[String(flight),...r.shuffle(['1','2','3','4','5','6','7','8','9'])]:[...(gap===other?[]:[values[other]]),...r.shuffle([-40,-25,20,35,50]).map(shift=>clock((asked?end:start)+shift))]
    const missing=gap===asked
    return {part:3,...options(r,missing?none:values[asked],missing?near.filter(v=>v!==values[asked]):[none,...near]),
      text:`Друг спрашивает: «${['Когда отходит катер?','Во сколько катер придёт?','К какому причалу идти?'][asked]}» Перед тобой билет.`,
      show:`<div class="check-ticket"><span>Рейс<b>К-${flight}</b></span>${names.map((name,i)=>`<span>${name}<b>${i===gap?'—':values[i]}</b></span>`).join('')}</div>`,
      ask:'Что ответить?',
      why:missing?`В поле «${names[asked]}» прочерк. Остальные числа отвечают на другие вопросы, поэтому ${asked===2?'причал':'время'} нужно уточнить.`:`${asked===2?'Этот номер':'Это время'} стоит в поле «${names[asked]}». Числа из других полей отвечают на другие вопросы.`}
  }
  function fiction(r){
    const made=['Имя для нового катера','Две строчки про маяк','Название для команды','Девиз капитана','Кличка корабельного кота','Начало сказки о море']
    const facts=['Время последнего рейса','Цена билета до острова','Глубина у причала','Телефон спасателей','Год постройки маяка','Расстояние до острова']
    const free=r.coin(),[one,many]=free?[made,facts]:[facts,made],right=r.pick(one)
    return {part:1,...options(r,right,r.shuffle(many)),
      text:'Луми ответил на четыре просьбы. Все ответы звучат гладко.',ask:free?'Какой ответ можно взять без проверки?':'Какой ответ нужно сверить с источником?',
      why:free?'Это придумывают, поэтому неверного ответа тут не бывает. В остальных просьбах нужны факты, и их стоит сверить с источником.':'Здесь нужен факт, и Луми мог ошибиться. Остальное придумывают, там неверного ответа не бывает.'}
  }

  // World 1. Every shelf is a list of short stories with the number of copies.
  function share(r){
    const [verb,...pairs]=r.pick([['ловит',['Кот','мышь'],['Вратарь','мяч']],['несёт',['Почтальон','письмо'],['Официант','поднос']],['чинит',['Часовщик','часы'],['Сапожник','туфли']],['рисует',['Художник','портрет'],['Ребёнок','солнце']],['варит',['Повар','суп'],['Бариста','кофе']]])
    const total=r.pick([4,5,10,20])
    let first
    do first=r.int(1,total-1); while(first*2===total)
    const counts=[first,total-first],i=r.int(0,1),word=pairs[i][1]
    return {part:1,answer:100*counts[i]/total,unit:'%',
      text:`Луми видит только слово «${verb}» и наугад вытягивает одну из ${total} строк.`,show:lines(pairs.map(([who,what],k)=>[`${who} ${verb} ${what}`,counts[k]])),
      ask:`Какова вероятность слова «${word}» в процентах?`,
      why:`Слово «${word}» стоит в ${counted(counts[i],'строке','строках','строках')} из ${total}, а ${counts[i]} : ${total} — это ${100*counts[i]/total} %.`}
  }
  function context(r){
    const [verb,one,two,[usual,rare]]=r.pick([['несёт','Почтальон','Сосед',['письмо','сумку']],['варит','Бариста','Мама',['кофе','суп']],['ловит','Кот','Щенок',['мышь','мяч']],['рисует','Художник','Сестра',['портрет','солнце']],['чинит','Часовщик','Дедушка',['часы','стул']]])
    const [low,high]=r.pair(1,6).sort((a,b)=>a-b),even='Шансы равны',right=r.pick([usual,rare,rare,even])
    const first=right===usual?high:low,second=right===rare?high:low
    // Without the second word the usual continuation always leads.
    const copies=Math.max(second-first+r.int(1,4),r.int(2,5))
    return {part:2,...options(r,right,[usual,rare,even]),
      text:`Луми видит два последних слова, «${two.toLowerCase()} ${verb}», и берёт самое частое продолжение.`,
      show:lines([[`${one} ${verb} ${usual}`,copies],[`${two} ${verb} ${usual}`,first],[`${two} ${verb} ${rare}`,second]]),ask:'Какое слово он поставит?',
      why:`Считать нужно только строки со словами «${two.toLowerCase()} ${verb}». В них ${right===even?`«${usual}» и «${rare}» встречаются одинаково часто`:`«${usual}» встречается ${counted(first,'раз','раза','раз')}, а «${rare}» ${counted(second,'раз','раза','раз')}`}. Строки со словом «${one.toLowerCase()}» не подходят.`}
  }
  function chain(r){
    const [begin,...ways]=r.pick([
      ['вратарь ловит',['мяч',['рукой','грудью']],['шайбу',['ловушкой','щитком']]],['повар варит',['суп',['грибной','овощной']],['кашу',['молочную','гречневую']]],
      ['капитан ведёт',['корабль',['домой','осторожно']],['катер',['быстро','тихо']]],['художник рисует',['море',['маслом','углём']],['лес',['акварелью','тушью']]]])
    const start=r.pair(1,8),next=ways.map(()=>r.pair(1,8)),verb=begin.split(' ')[1]
    const best=counts=>counts[0]>counts[1]?0:1,first=best(start),second=best(next[first])
    const phrase=(i,j)=>`${ways[i][0]} ${ways[i][1][j]}`
    return {part:3,...options(r,phrase(first,second),[phrase(first,1-second),phrase(1-first,0),phrase(1-first,1)]),
      text:'Луми каждый раз смотрит на два последних слова и берёт самое частое продолжение.',
      show:lines([...ways.map(([word],i)=>[`${begin} → ${word}`,start[i]]),...ways.flatMap(([word,ends],i)=>ends.map((end,j)=>[`${verb} ${word} → ${end}`,next[i][j]]))]),
      ask:`Как он закончит фразу «${begin}…»?`,
      why:`Сначала чаще идёт «${ways[first][0]}», ${start[first]} против ${start[1-first]}. Теперь последние слова «${verb} ${ways[first][0]}», и чаще идёт «${ways[first][1][second]}», ${next[first][second]} против ${next[first][1-second]}.`}
  }
  function trust(r){
    const people=r.shuffle([['Даша берёт','зонт'],['Петя читает','сказку'],['Маша пьёт','чай'],['Коля ловит','рыбу'],['Аня поёт','песню']])
    const few=r.int(1,2),some=r.int(8,9),total=r.pick([50,100]),many=total/50*r.int(45,48)
    const shown=[[few,few],[some,10],[many,total]].map(([hits,all],i)=>`${people[i][0]} → ${people[i][1]}, ${hits} из ${all}`)
    return {part:4,...options(r,shown[2],shown.slice(0,2)),
      text:'Луми сделал три прогноза. Рядом видно, сколько примеров подходит.',ask:'Какому из них можно доверять больше?',
      why:`${many} из ${total} — это ${100*many/total} %, и примеров тут ${total}. У прогноза «${some} из 10» их всего 10, а «${few} из ${few}» — это ${few===1?'один случай':'два случая'}. Чем больше примеров, тем надёжнее прогноз.`}
  }

  // World 2
  const identifiers=(r,pieces)=>{
    const numbers=r.shuffle(Array.from({length:97},(_,i)=>i+2))
    return Object.fromEntries(pieces.map((piece,i)=>[piece,numbers[i]]))
  }
  const dictionary=(r,ids)=>tiles(r.shuffle(Object.keys(ids)).map(piece=>tile(piece,ids[piece])).join(''))
  function decode(r){
    const parts=r.pick([['Привет',',','␣Луми','!'],['Маяк','␣горит','!'],['Катер','␣ждёт','?'],['Лодка',',','␣стой','!'],['Где','␣якорь','?']])
    const inner=parts.findIndex(piece=>piece.startsWith('␣')),bare=parts[inner].slice(1),sign=parts.at(-1),odd=sign==='!'?'?':'!'
    const ids=identifiers(r,[...parts,bare,odd,'Море'])
    const text=list=>spaced(list.join(''))
    return {part:1,...options(r,text(parts),[text(parts.with(inner,bare)),text(parts.with(-1,odd)),text(parts.with(0,'Море'))]),
      text:'Рация передаёт только номера. Знак ␣ показывает пробел.',show:dictionary(r,ids),ask:`Пришло ${parts.map(piece=>ids[piece]).join(', ')}. Что получилось?`,
      why:`${parts.map(piece=>`${ids[piece]} — «${piece}»`).join(', ')}. Куски склеиваются по порядку.`}
  }
  function split(word,pieces){
    const result=[]
    for(let at=0;at<word.length;){
      const fits=pieces.filter(piece=>word.startsWith(piece,at)).sort((a,b)=>b.length-a.length)
      result.push(fits[0]||word[at])
      at+=result.at(-1).length
    }
    return result
  }
  function greedy(r){
    const [word,...all]=r.pick([['водопад','вод','водо','пад','опа','до'],['снегоход','снег','снего','ход','гох','хо'],['пароход','пар','паро','ход','рох','хо'],['самокат','сам','само','кат','мок','ка'],['звездолёт','звезд','звездо','лёт','долё','ёт'],['луноход','лун','луно','ход','нох','хо']])
    const pieces=r.shuffle(all).slice(0,r.int(3,4)),parts=split(word,pieces)
    return {part:2,answer:parts.length,
      text:`Луми разбирает слово «${word}». Каждый раз он отделяет слева самый длинный кусок из словаря. Если подходящего нет, берёт одну букву.`,
      show:tiles(pieces.map(piece=>tile(piece)).join('')),ask:'Сколько токенов получится?',
      why:`Вышло ${parts.map(piece=>`«${piece}»`).join(' + ')}. Считаем части, их ${parts.length}.`}
  }
  function gap(r){
    const name=r.pick(['Аня','Луми','маяк','порт','Саша']),pieces=['Привет',',',name,'␣'+name,'!'],ids=identifiers(r,pieces)
    const row=list=>list.map(piece=>ids[piece]).join(', ')
    return {part:3,...options(r,row(['Привет',',','␣'+name,'!']),[row(['Привет',',',name,'!']),row(['Привет','␣'+name,',','!']),row([name,',','Привет','!'])]),
      text:'На открытке каждый знак важен, и пробел тоже.',show:dictionary(r,ids),ask:`Какие номера дадут «Привет, ${name}!»?`,
      why:`Пробел хранится внутри куска «␣${name}», его номер ${ids['␣'+name]}. С номером ${ids[name]} вышло бы «Привет,${name}!» без пробела.`}
  }
  function budget(r){
    const base=r.pick([['light','house','␣','20','26','!'],['Рейс','␣','К','-','7','␣','ждёт'],['RT','-','42','.','p','df'],['При','вет',',','␣','Лу','ми','!']])
    // Joining neighbours at random gives another dictionary for the same text.
    const join=()=>base.reduce((list,piece)=>list.length&&r.coin(.35)?list.with(-1,list.at(-1)+piece):[...list,piece],[])
    const goal=r.int(0,3)
    let a,b,limit
    do{
      a=join();b=join()
      limit=r.int(2,base.length)
    }while((a.length<=limit?1:0)+(b.length<=limit?2:0)!==[1,2,3,0][goal]||a.join('|')===b.join('|'))
    return {part:4,options:['Только А','Только Б','Оба','Ни один'],answer:goal,
      text:`Два словаря по-разному делят строку «${spaced(base.join(''))}». В сообщение помещается не больше ${limit} токенов.`,
      show:[['А',a],['Б',b]].map(([name,list])=>`<div class="check-split"><b>Словарь ${name}</b>${tiles(list.map(piece=>tile(piece)).join(''))}</div>`).join(''),ask:'Какой словарь подойдёт?',
      why:`По словарю А выходит ${counted(a.length,'токен','токена','токенов')}, по словарю Б ${b.length}, а помещается не больше ${limit}. Строка одна, но число токенов зависит от словаря.`}
  }

  // World 3. Two numbers in a fixed order describe a thing and its place on the map.
  const vector=numbers=>`[${numbers.join(', ')}]`
  const marks=[...'АБВГ']
  function plot(across,up,points){
    const cells=[3,2,1].flatMap(y=>[1,2,3].map(x=>points.findIndex(point=>point[0]===x&&point[1]===y)))
    return `<div class="lng-plot check-plot" role="img" aria-label="Карта. ${points.map(([x,y],i)=>`${marks[i]}: ${across.toLowerCase()} ${x}, ${up.toLowerCase()} ${y}`).join('. ')}.">
      <div class="lng-scale lng-y"><b>${up} →</b><span>3</span><span>2</span><span>1</span></div>
      <div class="lng-grid">${cells.map(i=>`<span>${i<0?'<i></i>':`<b>${marks[i]}</b>`}</span>`).join('')}</div>
      <div class="lng-scale lng-x"><span>1</span><span>2</span><span>3</span><b>${across} →</b></div></div>`
  }
  function locate(r){
    const [many,one,other,across,up]=r.pick([['Лодки','лодка','другая лодка','Скорость','Размер'],['Маяки','маяк','другой маяк','Высота','Яркость'],['Сорта чая','чай','другой чай','Крепость','Сладость']])
    const [x,y]=r.pair(1,3),free=[1,2,3].flatMap(a=>[1,2,3].map(b=>[a,b])).filter(point=>![vector([x,y]),vector([y,x])].includes(vector(point)))
    const points=r.shuffle([[x,y],[y,x],...r.shuffle(free).slice(0,2)]),find=(a,b)=>points.findIndex(point=>vector(point)===vector([a,b]))
    return {part:1,options:marks,answer:find(x,y),
      text:`${many} описаны двумя числами: сначала ${across.toLowerCase()}, потом ${up.toLowerCase()}.`,show:plot(across,up,points),ask:`Где на карте ${one} ${vector([x,y])}?`,
      why:`${across} ${x} — это ${['первый','второй','третий'][x-1]} столбец, ${up.toLowerCase()} ${y} — ${['нижний','средний','верхний'][y-1]} ряд. Там точка ${marks[find(x,y)]}. В точке ${marks[find(y,x)]} те же числа стоят наоборот, и это ${other}.`}
  }
  function nearest(r){
    const [song,...names]=r.shuffle(['Прилив','Шторм','Чайка','Якорь','Парус','Туман','Бриз']).slice(0,4)
    const any=()=>[r.int(1,5),r.int(1,5)],steps=([a,b])=>a+b,length=([a,b])=>Math.hypot(a,b)
    let goal,songs,gaps,best,rest
    // One song wins both by steps and by a straight line, and another one shares a number with the goal.
    do{
      goal=any()
      songs=names.map(any)
      gaps=songs.map(point=>point.map((n,i)=>Math.abs(n-goal[i])))
      best=gaps.reduce((a,b)=>steps(b)<steps(a)?b:a)
      rest=gaps.filter(gap=>gap!==best)
    }while(!steps(best)||steps(best)>2||!rest.some(gap=>gap.includes(0))||!rest.every(gap=>steps(gap)>steps(best)&&length(gap)>length(best)))
    const near=names[gaps.indexOf(best)]
    return {part:2,...options(r,near,names),
      text:`Песни описаны темпом и громкостью. Луми ищет песню, похожую на «${song}» ${vector(goal)}.`,show:facts(names.map((name,i)=>[`«${name}»`,vector(songs[i])])),ask:'Какая ближе всего?',
      why:`Отличия по местам: ${names.map((name,i)=>`«${name}» ${gaps[i].join(' и ')}`).join(', ')}. Меньше всего отличается «${near}». Одного совпавшего числа для сходства мало.`}
  }
  function differ(r){
    const names=r.shuffle(['Чайка','Волна','Буря','Мечта','Искра','Заря']).slice(0,3),odd=r.int(0,2),[a,b]=[0,1,2].filter(i=>i!==odd)
    const speed=r.pair(1,5),seats=r.pair(2,9),[useful,trap,idle]=r.shuffle(['Парус','Каюта','Мотор','Радио','Флаг']),bit=()=>r.int(0,1)
    // The twins share one value, the third boat has its own.
    const row=(name,twins,third)=>[name,...names.map((_,i)=>i===odd?third:twins)]
    const flag=bit(),same=bit(),first=bit()
    const news=[[useful,...names.map((_,i)=>i===odd?bit():i===a?first:1-first)],row(trap,same,1-same),row(idle,flag,flag)]
    return {part:3,...options(r,useful,[trap,idle]),
      text:'Луми описал три лодки. По скорости и числу мест две из них одинаковы. В новых свойствах 1 значит «есть», 0 значит «нет».',
      show:table(names,[row('Скорость',...speed),row('Места',...seats),...r.shuffle(news)]),ask:'Какое свойство поможет различить эти две лодки?',
      why:`«${names[a]}» и «${names[b]}» совпали по скорости и местам. Из новых свойств у них различается только «${useful}». Остальные числа у этих лодок одинаковы и расстояние между ними не меняют.`}
  }
  function meaning(r){
    const [word,...sides]=r.pick([
      ['лук',['еду','суп','грядка','салат'],['оружие','стрела','мишень','тетива']],['кран',['воду','капает','раковина','кухня'],['стройку','груз','бетон','этаж']],
      ['мышь',['зверька','нора','сыр','хвост'],['компьютер','экран','курсор','клавиатура']],['коса',['волосы','лента','причёска','бант'],['берег','песок','залив','прилив']],
      ['лист',['дерево','ветка','берёза','осень'],['бумагу','тетрадь','принтер','карандаш']],['месяц',['луну','небо','ночь','звёзды'],['календарь','январь','неделя','отпуск']]])
    const hints=r.pick([[2,0],[0,2],[2,1],[1,2],[3,0],[0,3],[3,1],[1,3]]).map((count,i)=>r.shuffle(sides[i].slice(1)).slice(0,count))
    const start=r.int(3,6),asked=r.int(0,1),after=[0,1].map(i=>start+hints[i].length-hints[1-i].length)
    const found=i=>`за ${sides[i][0]} ${hints[i].length?listed(hints[i].map(hint=>`«${hint}»`)):'подсказок нет'}`
    const step=(sign,list)=>list.length?` ${sign} ${list.length}`:''
    return {part:4,answer:after[asked],
      text:`У слова «${word}» начальный вектор ${vector([start,start])}. Первое число за ${sides[0][0]}, второе за ${sides[1][0]}. В игре каждая подсказка рядом переносит единицу в свою сторону.`,
      show:tiles(r.shuffle(hints.flat()).map(hint=>tile(hint)).join('')),ask:`Каким станет ${asked?'второе':'первое'} число?`,
      why:`${capital(found(0))}, ${found(1)}. ${start}${step('+',hints[asked])}${step('−',hints[1-asked])} = ${after[asked]}, а весь вектор теперь ${vector(after)}. Начальный вектор у слова всегда один, а соседи его уточняют.`}
  }

  // World 4. The neuron itself is unit() from models.js.
  const minus=n=>String(n).replace('-','−')
  const product=(inputs,weights)=>inputs.map((input,i)=>`${input} × ${weights[i]<0?`(${minus(weights[i])})`:weights[i]}`).join(' + ')
  function total(r){
    // One sensor is silent. The other two often have weights with different signs.
    const silent=r.int(0,2),less=r.int(1,4),active=r.shuffle(r.coin(.7)?[less+r.int(0,6),-less]:[less,r.int(2,6)])
    const inputs=[0,1,2].map(i=>Number(i!==silent)),weights=inputs.map(on=>on?active.pop():r.pick([-3,-2,2,3,4,5])),{sum}=unit(inputs,weights)
    return {part:1,answer:sum,
      text:'К нейрону пришли сигналы трёх датчиков. У каждого входа свой вес.',show:table(['Датчик 1','Датчик 2','Датчик 3'],[['Вход',...inputs],['Вес',...weights.map(minus)]]),ask:'Какую сумму получит нейрон?',
      why:`Сложим вклады: ${product(inputs,weights)} = ${sum}. Вход с нулём ничего не добавляет, какой бы вес у него ни был.`}
  }
  function adjust(r){
    const level=r.int(1,4),left=level+r.int(1,5),up=r.coin()
    // The smallest right weight that keeps the light on.
    const edge=level-left,right=up?edge:edge-1,before=up?right-1:right+1
    const sum=weight=>`${left} − ${-weight} = ${left+weight}`
    return {part:2,...options(r,minus(right),[right-1,right+1,right+2].map(minus)),
      text:`Слева и справа стоит по кораблю. Левый вес ${left}, свет горит при сумме от ${level}. ${up?`Правый вес был ${minus(edge-r.int(2,3))}, и Луми увеличивает его по единице.`:'Правый вес Луми уменьшает по единице: 0, −1, −2 и дальше.'}`,
      ask:`На каком правом весе свет ${up?'загорится':'погаснет'}?`,
      why:`При весе ${minus(before)} сумма ${sum(before)}, ${up?'этого мало':'этого ещё хватает'}. При весе ${minus(right)} получится ${sum(right)}, ${up?'порог достигнут, и свет загорается':`это меньше ${level}, и свет гаснет`}.`}
  }
  function exception(r){
    const level=r.int(1,3),fails=r.int(1,3),strong=level+r.int(0,3)
    // Exactly one case goes wrong: either both ships light the lamp or a single one is too weak.
    const second=fails===3?level+r.int(0,3):level-strong-r.int(1,2),weights=fails===1?[second,strong]:[strong,second]
    const sums=cases.map(pair=>unit(pair,weights).sum)
    return {part:3,options:dockLabels,answer:fails,
      text:`Свет нужен, только когда корабль ровно один. Луми взял левый вес ${minus(weights[0])}, правый ${minus(weights[1])}, свет горит при сумме от ${level}.`,ask:'При каких кораблях правило нарушится?',
      why:`Суммы для четырёх случаев: ${listed(sums.map(minus))}. ${fails===3?`При двух кораблях сумма ${sums[3]} не меньше ${level}, и свет горит, хотя нужна темнота.`:`Один корабль ${fails===1?'слева':'справа'} даёт ${minus(sums[fails])}, это меньше ${level}, и света нет, хотя он нужен.`} Одному нейрону это правило не по силам при любых весах, поэтому нужен ещё узел.`}
  }
  function relay(r){
    const inputs=r.pick([[1,1],[1,1],[1,0],[0,1]]),goal=r.int(0,3),any=()=>[r.pick([-2,-1,1,2,3]),r.pick([-2,-1,1,2,3])]
    let nodes,out
    do{
      nodes=[any(),any()]
      out=nodes.map(weights=>unit(inputs,weights))
    }while(out[0].on*2+out[1].on!==goal||String(nodes[0])===String(nodes[1]))
    return {part:4,options:['0 и 0','0 и 1','1 и 0','1 и 1'],answer:goal,
      text:'Узлы А и Б получают одни и те же сигналы. Узел передаёт дальше 1, если его сумма не меньше 1, иначе 0.',
      show:table(['Слева','Справа'],[['Сигнал',...inputs],['Веса А',...nodes[0].map(minus)],['Веса Б',...nodes[1].map(minus)]]),ask:'Что передадут дальше А и Б?',
      why:`${nodes.map((weights,i)=>`У ${marks[i]} сумма ${product(inputs,weights)} = ${minus(out[i].sum)}, дальше идёт ${out[i].on}.`).join(' ')} Следующий слой получает только эти ответы, а не суммы.`}
  }

  // World 5
  function pronoun(r){
    const he=[['енот','енота'],['пёс','пса'],['попугай','попугая'],['краб','краба'],['баклан','баклана']],she=[['чайка','чайку'],['кошка','кошку'],['лиса','лису'],['утка','утку'],['черепаха','черепаху']]
    const female=r.coin(),clear=r.coin(.65),[one,two]=r.shuffle(female?she:he),[odd]=r.shuffle(female?he:she)
    const [first,second]=clear?r.shuffle([one,odd]):[one,two],form=(animal,his,hers)=>she.includes(animal)?hers:his
    const met=r.pick([['заметил','заметила'],['догнал','догнала'],['разбудил','разбудила'],['обогнал','обогнала']])
    const [his,hers,where]=r.pick([['спрятался','спряталась','за бочку'],['подошёл','подошла','к воде'],['остановился','остановилась','у маяка'],['повернул','повернула','к причалу']])
    const word=female?'она':'он',none='По тексту не понять',kind=female?'женского':'мужского'
    return {part:1,...options(r,clear?one[0]:none,[first[0],second[0],none]),
      text:'Прочитай запись в журнале порта.',show:`<strong>${capital(first[0])} ${form(first,...met)} ${second[1]}. <mark>${capital(word)}</mark> ${female?hers:his} ${where}.</strong>`,ask:`К кому относится «${word}»?`,
      why:clear?`«${capital(word)}» ${kind} рода, поэтому подходит только ${one[0]}. ${capital(odd[0])} ${second===odd?`стоит ближе к этому слову, но ${female?'он ':'она '}`:''}${female?'мужского':'женского'} рода.`:
        `И ${one[0]}, и ${two[0]} ${kind} рода. Подходят ${female?'обе':'оба'}, поэтому нужен ещё один факт.`}
  }
  function reorder(r){
    const [a,b,c,d,e]=r.shuffle(['музей','парк','рынок','маяк','порт','театр','мост']),way=stops=>stops.join(' → ')
    const twin=way(r.pick([[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]]))
    return {part:2,...options(r,twin,[way([a,b,d]),way(r.shuffle([a,c,d])),way(r.shuffle([b,c,e]))]),
      text:'Луми потерял номера мест и видит маршрут как набор слов.',ask:`Какой маршрут он не отличит от «${way([a,b,c])}»?`,
      why:`В маршруте «${twin}» те же три слова, другой только порядок. В остальных есть новое слово, и набор меняется. Поэтому модель учитывает место каждого токена.`}
  }
  function portion(r){
    const words=r.shuffle(['порт','остров','маяк','катер','причал','берег']).slice(0,3),all=r.pick([4,5,10,20]),first=r.int(1,all-2),second=r.int(1,all-first-1)
    const values=[first,second,all-first-second],i=r.int(0,2)
    return {part:3,answer:100*values[i]/all,unit:'%',
      text:'Внимание сравнило запрос с тремя словами и превратило оценки в положительные числа.',show:facts(words.map((word,k)=>[word,values[k]])),
      ask:`Какую долю получит слово «${words[i]}», в процентах?`,
      why:`Все числа вместе дают ${all}, у слова «${words[i]}» ${values[i]}, а ${values[i]} : ${all} — это ${100*values[i]/all} %. Доли всех слов в сумме составят 100 %.`}
  }
  function heads(r){
    const [phrase,...parts]=r.pick([
      ['Катер идёт из порта мимо маяка к острову',['из порта','откуда идёт катер'],['мимо маяка','мимо чего идёт катер'],['к острову','куда идёт катер']],
      ['Утром Луми отправил письмо другу',['утром','когда отправили письмо'],['письмо','что отправил Луми'],['другу','кому отправили письмо']],
      ['Повар на кухне варит суп',['повар','кто готовит'],['на кухне','где готовят'],['суп','что готовят']],
      ['Вечером капитан ждёт гостей у причала',['вечером','когда ждёт капитан'],['гостей','кого ждёт капитан'],['у причала','где ждёт капитан']]])
    // Every head follows its own part of the phrase.
    const follows=r.shuffle([0,1,2]),asked=r.int(0,2),answer=follows.indexOf(asked)
    const shares=follows.map(main=>{
      const top=5*r.int(11,17),small=5*r.int(1,(100-top)/5-1),rest=[small,100-top-small]
      return parts.map((_,i)=>i===main?top:rest.pop())
    })
    return {part:4,options:['Голова А','Голова Б','Голова В'],answer,
      text:`Головы внимания А, Б и В прочитали фразу «${phrase}» и распределили доли.`,
      show:table(['А','Б','В'],parts.map(([words],i)=>[words,...shares.map(list=>list[i]+' %')])),ask:`Какая голова лучше передаст, ${parts[asked][1]}?`,
      why:`Об этом говорит часть «${parts[asked][0]}». Больше всего внимания ей отдаёт голова ${marks[answer]}, ${shares[answer][asked]} %. Остальные головы следят за другими частями, а слой соединяет их ответы.`}
  }
  function reach(r){
    const words=r.pick(['Катер вышел из порта рано утром','Луми пишет письмо старому другу','Капитан ждёт гостей у нового причала','Вечером на маяке зажигают яркий свет','Чайка села на мачту старой лодки']).split(' ')
    const place=r.int(2,words.length-1),open=r.coin(.65)
    return {part:5,answer:open?place:1,
      text:`Модель читает слева направо и не видит мест справа. ${open?'Внимание работает и переносит подсказки между местами.':'Внимание отключено, работает только сеть на каждом месте.'}`,
      show:tiles(words.map((word,i)=>`<span class="lng-tile${i+1===place?' check-now':''}"><b>${word}</b><small>место ${i+1}</small></span>`).join('')),
      ask:`О скольких словах узнает место ${place} за один блок, считая своё?`,
      why:open?`Внимание приносит подсказки со своего места и со всех мест левее. Это места с 1 по ${place}. Всё, что справа, закрыто маской.`:
        `Подсказки между местами переносит только внимание. Сеть обрабатывает каждое место отдельно, поэтому место ${place} знает лишь своё слово.`}
  }

  // World 6
  function nudge(r){
    const [seen,named,yes,no,weight]=r.pick([
      ['В письме есть слово «приз»','спаму','это спам','это обычное письмо','слова'],
      ['На снимке видны крылья','птице','птица','самолёт','крыльев'],
      ['Небо затянуло тучами','дождю','дождь был','дождя не было','туч']])
    // Whole tenths keep the arithmetic exact.
    const tenths=n=>minus(n/10).replace('.',','),goal=r.int(0,1),chance=r.int(1,9),change=10*goal-chance
    const before=r.pick([-5,-4,-3,-2,-1,1,2,3,4,5,6,7,8,9]),after=before+change
    return {part:1,...options(r,tenths(after),[before-change,change,before+chance,before,10*goal].map(tenths)),
      text:`${seen}, сигнал +1. Луми дал ${named} шанс ${tenths(chance)}, а в образце ${goal?yes:no}, то есть цель ${goal}. Вес ${weight} сейчас ${tenths(before)}, шаг обучения 1.`,
      ask:'Каким станет вес после поправки?',
      why:`Поправка равна цели минус прогноз: ${goal} − ${tenths(chance)} = ${tenths(change)}. Прибавим её к весу: ${tenths(before)} ${change<0?'−':'+'} ${tenths(Math.abs(change))} = ${tenths(after)}. ${goal?'Вес вырос, и в следующий раз шанс верного ответа будет выше.':'Вес уменьшился, и в следующий раз шанс неверного ответа будет ниже.'}`}
  }
  function accuracy(r){
    const known=r.pick([40,50,60,80]),learned=known-r.int(0,2),held=r.pick([10,20,25]),solved=r.int(Math.ceil(held*.4),Math.floor(held*.8))
    return {part:2,answer:100*solved/held,unit:'%',
      text:`Луми учился на ${known} примерах, ещё ${held} отложили для проверки. Теперь он верно решает ${learned} из ${known} знакомых и ${solved} из ${held} отложенных.`,
      ask:'Какой точности ждать на новых примерах, в процентах?',
      why:`Знакомые примеры сеть могла просто запомнить. Отложенных она при обучении не видела, поэтому судим по ним: ${solved} : ${held} — это ${100*solved/held} %.`}
  }
  function stop(r){
    const every=r.pick([5,10,20]),turn=r.int(1,3),steps=i=>String(every*(i+1))
    // Errors on familiar examples keep falling. On new ones they grow again after the turn.
    const known=[r.int(38,46)],fresh=[known[0]+r.int(1,4)]
    for(let i=1;i<5;i++){
      known.push(known[i-1]-r.int(6,9))
      fresh.push(fresh[i-1]+(i>turn?r.int(3,7):-r.int(4,6)))
    }
    return {part:3,...options(r,steps(turn),[4,turn-1,turn+1,0,1,2,3].map(steps)),
      text:`Луми учится, и каждые ${every} шагов его проверяют. В таблице число ошибок на 100 примеров.`,
      show:table(['Знакомые','Новые'],known.map((count,i)=>[steps(i)+' шагов',count,fresh[i]])),ask:'После скольких шагов лучше остановиться?',
      why:`На новых примерах меньше всего ошибок после ${steps(turn)} шагов, их ${fresh[turn]}. Дальше знакомые примеры получаются всё лучше, а новые хуже. Сеть запоминает свою подборку, это переобучение.`}
  }
  function lesson(r){
    const goal=r.int(0,2)
    const [rows,why]=[
      ()=>[[['Отрывок из рассказа',r.pick(['У причала стоял катер. К вечеру поднялся ветер, и волны стали выше.','Маяк построили на скале. Его свет видно за двадцать километров.','Над рынком кружили чайки. Рыбаки раскладывали утренний улов.','Ночью выпал снег. Утром дети лепили у порта снеговика.'])]],
        'Здесь только текст, и верное продолжение уже есть в нём самом: закрой следующее слово и сверь. Так идёт предварительное обучение.'],
      ()=>[r.pick([['Сократи письмо до одной фразы.','Встречаемся в пять у маяка.'],['Переведи на русский слово «ship».','Корабль.'],['Придумай имя для катера.','«Попутный ветер».'],['Объясни прилив ребёнку.','Луна тянет воду к себе, и море поднимается.']]).map((text,i)=>[i?'Образец ответа':'Просьба',text]),
        'Здесь есть просьба и готовый хороший ответ. На таких парах модель, которая уже умеет продолжать текст, учится выполнять просьбы.'],
      ()=>{
        const [short,long]=r.pick([['Катер уходит в 9:40.','История расписаний началась давно, и сначала о ней.'],['Возьми зонт, будет дождь.','Погода бывает разной, решай по обстоятельствам.'],['Музей закрыт, приходи завтра.','Музеи хранят много интересного.']]),turned=r.coin()
        return [[['Ответ А',turned?long:short],['Ответ Б',turned?short:long],['Человек выбрал','Ответ '+(turned?'Б':'А')]],
          'Здесь два ответа и выбор человека. По таким сравнениям модель учится отвечать так, как люди считают удачнее.']
      }][goal]()
    return {part:4,options:['Продолжать текст','Выполнять просьбы','Выбирать удачный ответ'],answer:goal,
      text:'Перед тобой один пример из обучающей подборки.',show:notes(rows),ask:'Чему учит такой пример?',why}
  }
  function updates(r){
    const first=10*r.int(2,9),again=r.int(5,19)
    return {part:5,answer:first+again,
      text:'Это журнал Луми за месяц. За один шаг обучения веса меняются один раз.',
      show:facts(r.shuffle([['Обучение, шагов',first],['Дообучение, шагов',again],['Разговоры, сообщений',50*r.int(3,18)],['Копирование весов, раз',r.int(2,5)]])),ask:'Сколько раз изменились веса?',
      why:`Веса меняют только обучение и дообучение: ${first} + ${again} = ${first+again}. Разговор меняет текст на входе, а при копировании числа остаются прежними.`}
  }

  // World 7
  function score(r){
    const [phrase,...words]=r.pick([[['Зимой','на','улице'],'снег','дождь'],[['Утром','на','траве'],'роса','тень'],[['Вечером','в','порту'],'огни','туман'],[['Летом','у','моря'],'жара','ветер']])
    let pairs,sum
    do{
      pairs=phrase.map(()=>[r.int(0,3),r.int(0,3)])
      sum=[0,1].map(i=>pairs.reduce((all,pair)=>all+pair[i],0))
    }while(sum[0]===sum[1])
    const lead=Number(sum[1]>sum[0]),asked=r.coin(.7)?lead:1-lead,scores=sum.map((n,i)=>Math.max(0,n-sum[1-i]))
    return {part:1,answer:scores[asked],
      text:`Луми выбирает слово: первое число в паре за «${words[0]}», второе за «${words[1]}». Он складывает пары, вычитает из каждого числа соседнее и заменяет отрицательные нулями.`,
      show:facts(phrase.map((word,i)=>[`«${word}»`,vector(pairs[i])])),ask:`Какую оценку получит «${words[asked]}»?`,
      why:`Сумма пар ${vector(sum)}. Для слова «${words[asked]}» ${sum[asked]} − ${sum[1-asked]} = ${minus(sum[asked]-sum[1-asked])}${asked===lead?'':', отрицательное число заменяем нулём'}. Потом softmax превратит оценки ${vector(scores)} в шансы, и больший получит «${words[lead]}».`}
  }
  function loop(r){
    const request=r.int(4,12),step=r.int(3,7),which=['третий','четвёртый','пятый','шестой','седьмой'][step-3]
    return {part:2,answer:request+step-1,
      text:`В запросе ${counted(request,'токен','токена','токенов')}. Луми пишет ответ по одному токену.`,ask:`Сколько токенов на входе сети, когда она выбирает ${which} токен ответа?`,
      why:`К этому шагу в ответе уже ${counted(step-1,'токен','токена','токенов')}, и каждый вернулся на вход: ${request} + ${step-1} = ${request+step-1}. Сам ${which} токен появится только после расчёта.`}
  }
  const drawn=r=>r.shuffle(['луна','маяк','туман','катер','волна','чайка']).slice(0,3)
  function sample(r){
    const words=drawn(r),first=5*r.int(4,12),second=5*r.int(2,(100-first)/5-2)
    const chances=[first,second,100-first-second],hit=r.int(0,2)
    // The point never falls on a border between two words.
    const point=[0,first,first+second][hit]+5*r.int(0,chances[hit]/5-1)+r.int(1,4)
    return {part:3,...options(r,words[hit],words),
      text:`Шансы слов выложили по порядку на шкалу от 0 до 100. Случайная точка попала на ${point}.`,show:facts(words.map((word,i)=>[word,chances[i]+' %'])),ask:'Какое слово выпадет?',
      why:`Участки по порядку: «${words[0]}» до ${first}, «${words[1]}» до ${first+second}, «${words[2]}» до 100. Точка ${point} попала на слово «${words[hit]}». В следующий раз точка может быть другой, поэтому и ответы бывают разными.`}
  }
  // Shares in whole percents that still give 100 together.
  function percents(scores,heat){
    const powers=scores.map(n=>Math.exp(n/heat)),all=powers.reduce((a,b)=>a+b),exact=powers.map(n=>100*n/all),whole=exact.map(Math.floor)
    const order=exact.map((n,i)=>[n-whole[i],i]).sort((a,b)=>b[0]-a[0])
    for(let left=100-whole.reduce((a,b)=>a+b),k=0;k<left;k++)whole[order[k][1]]++
    return whole
  }
  function temperature(r){
    const words=drawn(r),scores=r.shuffle(r.pick([[2,1,0],[2,1.5,0],[1.5,.5,0],[2,.5,0],[1.5,1,0]]))
    const heat=r.shuffle([.5,1,2]),shares=heat.map(t=>percents(scores,t)),high=r.coin(),answer=heat.indexOf(high?2:.5),top=scores.indexOf(Math.max(...scores))
    return {part:3,options:['Столбец А','Столбец Б','Столбец В'],answer,
      text:'Луми трижды посчитал шансы по одним и тем же оценкам. Менялась только температура.',
      show:table(['А','Б','В'],words.map((word,i)=>[word,...shares.map(list=>list[i]+' %')])),ask:`В каком столбце температура ${high?'выше':'ниже'} всего?`,
      why:high?`В столбце ${marks[answer]} шансы ближе всего друг к другу. Высокая температура сглаживает разницу, и редкие слова выпадают чаще. Факты она не проверяет.`:
        `В столбце ${marks[answer]} слово «${words[top]}» получило больше всего, ${shares[answer][top]} %. Низкая температура усиливает разрыв, и ответы чаще повторяются. Верными они от этого не становятся.`}
  }
  function room(r){
    const size=r.pick([2000,4000,8000]),[rules,question,reply]=[100*r.int(1,4),100*r.int(1,5),100*r.int(3,8)],left=size-rules-question-reply
    return {part:4,answer:left,
      text:`Окно контекста вмещает ${size} токенов. Инструкция занимает ${rules}, вопрос ${question}, на ответ нужно ${reply}.`,ask:'Сколько токенов прошлой беседы поместится?',
      why:`Инструкция, беседа, вопрос и ответ делят одно окно: ${size} − ${rules} − ${question} − ${reply} = ${left}. Того, что не поместилось, модель не увидит.`}
  }

  // World 8
  function claim(r){
    const start=r.int(8,17)*60+5*r.int(0,11),two=(from,to,text)=>r.pair(from,to).map(text)
    // Every field has a value from the ticket and another one that Lumi may invent.
    const fields=r.shuffle([['Рейс',...two(2,9,n=>'К-'+n)],['Отправление',clock(start),clock(start+5*r.int(3,9))],['Причал',...two(2,9,String)],['Место',...two(10,60,String)],['Цена',...two(6,18,n=>n*10+' монет')]])
    const printed=fields.slice(0,3),[wrong]=printed,missing=fields[3]
    const said=r.shuffle([...printed,missing]).map(field=>[field,`${field[0]} ${field[field===wrong?2:1]}`]),refuted=r.coin()
    return {part:1,options:said.map(([,text])=>text),answer:said.findIndex(([field])=>field===(refuted?wrong:missing)),
      text:`Луми посмотрел на билет и написал: «${said.map(([,text],i)=>i?text[0].toLowerCase()+text.slice(1):text).join(', ')}».`,
      show:`<div class="check-ticket">${r.shuffle(printed).map(([name,value])=>`<span>${name}<b>${value}</b></span>`).join('')}</div>`,
      ask:refuted?'Какую деталь билет опровергает?':'Какую деталь по билету не проверить?',
      why:refuted?`На билете в поле «${wrong[0]}» стоит ${wrong[1]}, а в ответе ${wrong[2]}. Поля «${missing[0]}» на билете нет, такую деталь он не подтверждает и не опровергает.`:
        `Поля «${missing[0]}» на билете нет, поэтому для проверки нужен другой источник. А поле «${wrong[0]}» есть, и ответ ему противоречит: на билете ${wrong[1]}.`}
  }
  function forgotten(r){
    const conditions=r.shuffle(['Мне нужен рейс после 10:00','Нас четверо','С нами собака','Берём два велосипеда','Вернуться нужно до вечера','Билет не дороже 100 монет']).slice(0,5)
    const last=r.int(3,4),from=6-last,lost=r.int(0,from-1)
    return {part:2,...options(r,conditions[lost],conditions.slice(from)),
      text:`Приложение передаёт модели только ${last===3?'три':'четыре'} последних сообщения.`,show:notes([...conditions,'Какой катер посоветуешь?'].map((text,i)=>[i+1,text]),' check-chat'),
      ask:'Какое условие модель не увидит?',
      why:`До модели дойдут сообщения с ${from+1} по 6. «${conditions[lost]}» — это сообщение ${lost+1}. Ты видишь его на экране, а модель нет, поэтому повтори условие в самом вопросе.`}
  }
  function source(r){
    const [flight,other]=r.pair(2,9).map(n=>'К-'+n),month=r.pick(['мая','июня','июля','августа']),[a,b,c,d]=r.shuffle([1,2,3,4,5,6,7,8,9])
    const clear=r.coin(.75),old=r.int(2,18),fresh=clear?old+r.int(1,4):old,letter=fresh+r.int(0,2),wrong=fresh+r.int(0,2)
    const ways=[...[a,b,c].map(n=>'К причалу '+n),'Сначала уточнить в порту']
    return {part:3,...options(r,clear?ways[1]:ways[3],ways),
      text:`Сегодня ${Math.max(letter,wrong)+1} ${month}, ты едешь рейсом ${flight}. Луми нашёл четыре записи.`,
      show:notes(r.shuffle([[`Объявление порта, ${old} ${month}`,`Рейс ${flight}, причал ${a}`],[`Объявление порта, ${fresh} ${month}`,`Рейс ${flight}, причал ${b}`],[`Письмо друга, ${letter} ${month}`,`Рейс ${flight}, причал ${c}`],[`Объявление порта, ${wrong} ${month}`,`Рейс ${other}, причал ${d}`]])),
      ask:'Куда идти?',
      why:clear?`О рейсе ${flight} порт писал дважды, действует более позднее объявление, от ${fresh} ${month}. Друг мог ошибиться, а ещё одно объявление относится к другому рейсу.`:
        `Порт выпустил два объявления о рейсе ${flight} в один день, и причалы в них разные. Ни источник, ни дата спор не решают, поэтому нужно спросить.`}
  }
  function remainder(r){
    const [up,each,story,ask,more]=r.pick([
      [true,r.pick([20,30,40,50]),(each,all)=>`В автобусе ${each} мест, а туристов ${all}.`,'Сколько автобусов нужно, чтобы увезти всех?','Для остатка нужен ещё один автобус'],
      [true,r.pick([5,6,8,12]),(each,all)=>`В коробку входит ${each} чашек, а упаковать нужно ${all}.`,'Сколько коробок понадобится?','Для остатка нужна ещё одна коробка'],
      [false,r.pick([15,20,30,40]),(each,all)=>`Билет стоит ${each} монет, а в кошельке ${all}.`,'Сколько билетов можно купить?','На ещё один билет этого не хватит'],
      [false,r.pick([5,6,8]),(each,all)=>`На одну полку нужно ${each} досок, а всего их ${all}.`,'Сколько полок получится?','На ещё одну полку этого не хватит']])
    const full=r.int(2,6),rest=r.int(1,each-1),all=full*each+rest,answer=up?full+1:full,said=full+r.int(0,1)
    return {part:4,answer,
      text:`${story(each,all)} Луми разделил и ответил: ${said}.`,ask,
      why:`Проверим обратным счётом: ${full} × ${each} = ${full*each}, остаётся ${rest}. ${more}, ${up?'всего':'поэтому'} ${answer}. ${said===answer?'Луми не ошибся.':'Числа у Луми верные, а вывод нет.'}`}
  }

  const makers={
    intro:[letters,ticket,fiction],words:[share,context,chain,trust],tokens:[decode,greedy,gap,budget],
    vectors:[locate,nearest,differ,meaning],beacon:[total,adjust,exception,relay],attention:[pronoun,reorder,portion,heads,reach],
    training:[nudge,accuracy,stop,lesson,updates],generation:[score,loop,sample,temperature,room],errors:[claim,forgotten,source,remainder]
  }
  const size=3
  function tasks(key,seed){
    const r=chance(seed)
    return r.shuffle(makers[key]).slice(0,size).map(make=>make(r))
  }
  return {size,tasks,has:key=>Object.hasOwn(makers,key)}
})()

function drawCheck(key){
  const w=worlds[key],c=state[key].check
  const renew=()=>{Object.assign(c,{seed:Math.floor(Math.random()*2**31),answers:[],at:0})}
  const whole=n=>Number.isInteger(n)&&n>=0
  if(!whole(c.seed)||!whole(c.at)||!Array.isArray(c.answers))renew()
  state.last=key
  save()
  opened={key,step:state[key].at,level:'check'}
  main.innerHTML=`<div class="expedition wrap ${key}">
    <div class="breadcrumbs">
      <a class="inline" href="#map">${icon('back',17)}Карта</a>
      <span>${w.label} <i>·</i> ${w.name}</span>
      <button class="square reset" aria-label="Новые числа" title="Новые числа">${icon('reset')}</button>
    </div>
    <section class="station check"></section>
    <div class="caption"><span>${icon('info',16)}Числа учебные и каждый раз новые. Засчитывается первый ответ.</span></div>
  </div>`
  const board=main.querySelector('.check')
  main.querySelector('.reset').onclick=()=>{
    renew()
    save()
    paint(true)
    announce('Новые задания готовы')
  }
  const tasks=()=>checks.tasks(key,c.seed)
  const right=(task,i)=>c.answers[i]===task.answer
  const section=(part,i)=>`<a class="inline" href="#theory/${key}/${part}?from=${key}.${i+1}.check">${icon('book',16)}${theory[key].parts[part-1].heading}</a>`
  const top=(list,now)=>`<div class="step-top"><span>${now<checks.size?`Задание ${now+1} из ${checks.size}`:'Итог'}</span>
    <div class="check-bars" aria-hidden="true">${list.map((task,i)=>`<i class="${i<c.answers.length?right(task,i)?'right':'miss':i===now?'now':''}"></i>`).join('')}</div></div>
    <h1 tabindex="-1">Проверь себя</h1>`

  function paint(moved){
    const list=tasks(),now=Math.min(c.at,c.answers.length)
    if(now>=checks.size)result(list)
    else question(list,now)
    if(moved){
      board.querySelector('h1').focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  }
  function question(list,now){
    const task=list[now],done=now<c.answers.length,given=c.answers[now],ok=done&&right(task,now)
    const shown=value=>task.options?`«${task.options[value]}»`:value+(task.unit?' '+task.unit:'')
    const why=`${ok?'Верно. ':`Верный ответ ${shown(task.answer)}. `}${task.why}`
      // Formulas, dashes and percent signs stay with their numbers. Only a long sum may break at a plus.
      .replace(/ \+ (?=[\d,]+ =)/g,'\u00a0+\u00a0').replace(/ ([=×−:]) /g,'\u00a0$1\u00a0').replace(/ (?=[—%])/g,'\u00a0')
    board.innerHTML=`${top(list,now)}
      <div class="workspace"><p>${task.text}</p>
        ${task.show?`<div class="board">${task.show}</div>`:''}
        <p class="check-ask" id="check-ask">${task.ask}</p>
        ${task.options?`<div class="choices" role="group" aria-labelledby="check-ask">${task.options.map((text,i)=>
          `<button class="choice${done&&i===task.answer?' right':done&&i===given?' miss':''}" data-do="answer${i}"${done?' disabled':''} aria-pressed="${done&&i===given}">${text}</button>`).join('')}</div>`:
          `<form class="check-form"><input type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-labelledby="check-ask"${done?` value="${given}" disabled`:''}>${task.unit?`<span>${task.unit}</span>`:''}
            ${done?'':'<button class="primary">Ответить</button>'}</form>`}
        ${done?explain(why,ok):'<p class="small check-note" role="status"></p>'}
        ${done&&!ok?`<p class="check-again">Повтори раздел ${section(task.part,now)}</p>`:''}
      </div>
      <div class="step-footer"><a class="inline" href="${route(key,0)}">${icon('back',16)}К опытам</a>
        ${done?`<button class="primary advance" aria-describedby="check-why">${now+1<checks.size?'Дальше':'К итогу'} ${icon('arrow',17)}</button>`:''}</div>`
    if(done)board.querySelector('.feedback').id='check-why'
    const answer=value=>{
      c.answers=[...c.answers,value]
      if(c.answers.length===checks.size){
        const score=list.filter(right).length
        c.best=Math.max(whole(c.best)?c.best:0,score)
      }
      save()
      paint()
      board.querySelector('.advance').focus({preventScroll:true})
      reveal(board.querySelector('.feedback'))
    }
    board.querySelectorAll('[data-do]').forEach((b,i)=>{b.onclick=()=>answer(i)})
    const form=board.querySelector('form'),next=board.querySelector('.advance')
    if(form&&!done)form.onsubmit=event=>{
      event.preventDefault()
      const typed=/^\s*(\d+)\s*%?\s*$/.exec(form.querySelector('input').value)
      if(typed)answer(Number(typed[1]))
      else board.querySelector('.check-note').textContent='Напиши ответ целым числом.'
    }
    if(next)next.onclick=()=>{
      c.at=now+1
      save()
      paint(true)
    }
  }
  function result(list){
    const score=list.filter(right).length,perfect=score===checks.size
    board.innerHTML=`${top(list,checks.size)}
      <div class="workspace">
        <div class="check-score">${lumi(perfect?'happy':'smile',score)}<div><b>Верно ${score} из ${checks.size}</b>
          <p>${perfect?'Ты применил всё это к новым числам. Можно идти дальше.':score===checks.size-1?'Почти всё получилось. Перечитай раздел с ошибкой и попробуй другие числа.':'Числа были новыми, это непросто. Перечитай разделы с ошибками и попробуй ещё раз.'}</p>
          ${c.best>score?`<p class="small">Лучший результат ${c.best} из ${checks.size}</p>`:''}</div></div>
        <ul class="check-list">${list.map((task,i)=>`<li class="${right(task,i)?'right':'miss'}">${icon(right(task,i)?'check':'close',17)}<span><span class="sr">${right(task,i)?'Верно. ':'Ошибка. '}</span>${right(task,i)?theory[key].parts[task.part-1].heading:section(task.part,i)}</span></li>`).join('')}</ul>
      </div>
      <div class="step-footer"><a class="inline" href="${route(key,0)}">${icon('back',16)}К опытам</a>
        <button class="${perfect?'secondary':'primary'} advance">Новые числа ${icon('shuffle',17)}</button>${perfect?`<a class="primary" href="#map">К карте ${icon('arrow',17)}</a>`:''}</div>`
    board.querySelector('.advance').onclick=()=>{
      renew()
      save()
      paint(true)
    }
  }
  paint()
}
