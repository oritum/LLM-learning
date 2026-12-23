'use strict'

const scenes={
  intro:[
    ['Что умеет чат с ИИ?','Ответы написаны заранее. Луми показывает примеры работы готовой модели.',
      ['Выбери задание и прочитай ответ Луми.','Попробуй все три кнопки. В каком ответе можно проверить каждое слово?'],explore],
    ['Можно ли верить Луми?','Браузер точно сравнивает буквы в слове. Ответ Луми подготовлен для игры.',
      ['Произнеси слово по слогам и проверь каждый слог.','В слове «ка-ра-ван» выбери вторую, четвёртую и шестую буквы.'],countLetters],
    ['Проверь время отправления','Билеты и время вымышлены. Выбор сверяется с полем билета.',
      ['Посмотри именно на время отправления, а не прибытия.','В первом билете выбери 14:20. Если нужного времени нет, его стоит уточнить.'],ticket]
  ],
  words:[
    ['Каким будет следующее слово?','Счётчик использует шесть коротких фраз. Каждая считается один раз.',
      ['Какое слово лучше всего подходит к вратарю?','Для начала выбери любой вариант. Затем посмотри, какую часть фразы видит Луми.'],predict],
    ['Что изменит одно слово?','Доли считаются по совпавшим строкам. Это не оценка достоверности.',
      ['Сравни строки со словом «ловит» и со словами «Вратарь ловит».','Переключись на два слова. Сколько из оставшихся строк заканчиваются ловлей мыши?'],context],
    ['Собери фразу по одному слову','Счётчик ищет два последних слова. При жеребьёвке все совпавшие строки равновероятны.',
      ['Нажми на продолжение. Подсвеченные слова станут новым началом для поиска.','Дойди до точки. Начни снова и после слова «мяч» выбери другой путь.'],generate],
    ['Достаточно ли примеров?','Показана частота на новой полке примеров. Она не даёт обещания о реальном мире.',
      ['Посмотри, сколько раз в примерах вообще встречается «Даша берёт».','Одного совпадения хватит для прогноза по полке. Оно не доказывает, что Даша всегда берёт одно и то же.'],transfer]
  ],
  beacon:[
    ['Когда зажжётся маяк?','Простой пороговый нейрон. Корабли и маяк — игровая аналогия.',
      ['Включи отдельно левый и правый сигналы. Сравни числа на линиях.','Проверь каждый берег по отдельности. Если сумма хотя бы 1, лампа загорается.'],signal],
    ['Настрой левый канал','Вход умножается на вес. Для свечения сумма должна быть не меньше 1.',
      ['Сначала проверь левый корабль без правого. Теперь проверь оба. Как правый может отменить левый?','Попробуй +1 слева и −1 справа. Вместе они дадут ноль. Затем проверь все четыре случая.'],calibrate],
    ['А если нужен ровно один?','Перебор проверяет 25 пар целых весов от −2 до 2. Порог остаётся равным 1.',
      ['Попробуй сделать оба одиночных сигнала достаточно сильными. Что произойдёт с суммой?','При двух положительных вкладах вместе маяк тоже загорится. Проверь это перебором.'],limits],
    ['Собери сеть для маяка','В схеме три пороговых нейрона. Свет показывает результат вычисления, а не работу мозга.',
      ['Первый узел уже замечает только левый корабль. Второй должен замечать только правый.','Во втором узле поставь −1 для левого и +1 для правого входа. Соедини оба узла с лампой и проверь сеть.'],combine]
  ]
}

function safe(value){
  return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
function button(id,text,cls='choice',selected){
  return `<button class="${cls}" data-do="${id}"${selected===undefined?'':` aria-pressed="${Boolean(selected)}"`}>${text}</button>`
}
function row(options,selected,prefix=''){
  return `<div class="choices">${options.map((txt,i)=>button(prefix+i,txt,'choice',selected===i)).join('')}</div>`
}
function explain(text,success=false){
  return `<p class="feedback${success?' good':''}" role="status">${success?icon('check',18):icon('bulb',18)}<span>${text}</span></p>`
}
function says(t,mood='smile'){
  return `<div class="says">${lumi(mood)}<div><small>Луми</small><p>${t}</p></div></div>`
}

// The active trial owns only its workspace. Progress, tabs and hints live outside.
function reveal(target){
  if(!target)return
  const rect=target.getBoundingClientRect()
  if(rect.bottom>innerHeight||rect.top<0)target.scrollIntoView({block:'nearest'})
}
function redraw(root,html,action){
  const current=root.contains(document.activeElement)?document.activeElement.dataset.do:null
  root.innerHTML=html
  root.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.do
    action(id)
    const feedback=root.querySelector('.feedback')
    if(id==='draw'&&root.querySelector('.sampling'))reveal(root.querySelector('.sampling'))
    else if(feedback&&!id.startsWith('dock'))reveal(feedback)
  })
  if(current){
    const focus=[...root.querySelectorAll('[data-do]')].find(b=>b.dataset.do===current)||root.querySelector('button:not(:disabled)')
    focus?.focus({preventScroll:true})
  }
}
function explore({root,d,save,finish}){
  const tasks=[
    ['spark','Сочинить','Придумай две строчки про маяк.','Над волной горит маяк,<br>Ночь надела синий фрак.','Можно сочинить много разных концовок. Важно, чтобы получился образ и слышалась рифма.'],
    ['text','Перевести','Как по-английски «Мне нравится море»?','I like the sea.','Здесь слова другие, а смысл сохранился. При переводе важно проверить именно смысл.'],
    ['chat','Ответить','Почему днём видно Луну?','Луна отражает солнечный свет. Иногда она над горизонтом и достаточно яркая, чтобы мы видели её даже днём.','Такой ответ можно проверить по книге о космосе. Гладкий текст сам по себе ничего не доказывает.']
  ]
  if(!Array.isArray(d.seen))d.seen=[]
  function paint(){
    const current=tasks[d.task]
    redraw(root,`<p>Луми пока учится. У него есть три примера ответов из чата с ИИ. Какое задание кажется тебе самым сложным? Начни с него.</p>
      <div class="board studio-board">${current?says(`<strong>${current[2]}</strong><span class="reply">${current[3]}</span>`,'happy'):says('Выбери задание. Посмотрим, что получится!')}
      <div class="choices">${tasks.map(([g,t],i)=>button(i,`${icon(d.seen.includes(i)?'check':g,18)}${t}`,'choice',i===d.task)).join('')}</div></div>
      ${current?explain(current[4]+(d.seen.length===3?' Во всех трёх примерах текст могла бы написать одна и та же программа. Её называют языковой моделью. А где она может ошибиться?':' Попробуй и другие задания.'),d.seen.length===3):'<p class="small">Открой все три примера. Их можно сравнивать в любом порядке.</p>'}`,id=>{
        d.task=+id
        if(!d.seen.includes(+id))d.seen.push(+id)
        if(d.seen.length===3)finish()
        save()
        paint()
      })
  }
  paint()
}
function countLetters({root,d,finish,save}){
  const letters=[...'караван']
  if(!Array.isArray(d.marked))d.marked=[]
  function paint(){
    const correct=letters.every((ch,i)=>(ch==='а')===d.marked.includes(i))
    redraw(root,`${says('Я насчитал <strong>две</strong> буквы «а» в слове «караван».')}
      <p>Как думаешь, Луми прав?</p>${row(['Да, их две','Кажется, ошибся'],d.guess,'guess')}
      ${d.guess!=null?`<div class="board"><b>Отметь каждую букву «а»</b>
        <div class="letters">${letters.map((l,i)=>`<button aria-label="${i+1}. ${l}" data-do="${i}" aria-pressed="${d.marked.includes(i)}">${l}</button>`).join('')}</div>
        <div class="actions"><span>Отмечено <strong>${d.marked.length}</strong></span>${button('check','Сверить','primary')}</div></div>`:''}
      ${d.checked?correct?explain((d.guess===0?'Первая догадка не подтвердилась. ':'Ты заметил ошибку. ')+'Букв «а» три. Модель подбирает продолжение текста и может пропустить букву. Перебор проверяет каждую позицию по очереди. Почему компьютер, который считает, вообще умеет разговаривать?',true):explain('Пройди по буквам слева направо. Отметь только «а» во всех трёх слогах.') :''}`,id=>{
          if(id.startsWith('guess'))d.guess=Number(id.at(-1))
          else if(id==='check'){
            d.checked=true
            if(correct)finish()
          }else{
            d.checked=false
            d.marked=d.marked.includes(+id)?d.marked.filter(k=>k!==+id):d.marked.concat(+id)
          }
          save()
          paint()
        })
  }
  paint()
}

function ticket({root,d,save,finish,award}){
  function paint(){
    const n=d.second?1:0
    const ok=d.pick===(n?2:0)
    const decision=n?'Время не указано. Попросим уточнить его в кассе.':'На билете стоит 14:20. Мы сверили ответ с источником.'
    redraw(root,`<p>Луми предлагает прийти к отправлению в 14:40. Что скажешь другу, который едет с тобой?</p>
      <div class="ticket"><div class="ticket-stub">${icon('ship',35)}<small>Билет ${n+1}/2</small></div>
      <div><strong>Порт ${icon('arrow',17)} ${n?'Маяк':'Остров слов'}</strong>
      <div class="schedule"><span>Отправление<b>${n?'—':'14:20'}</b></span><span>Прибытие<b>15:10</b></span></div></div></div>
      ${row(['Едем в 14:20','Едем в 14:40','Нужно уточнить'],d.pick)}
      ${d.pick!=null?explain(ok?decision:n?'Без времени отправления даже знакомое число остаётся догадкой. Посмотри на прочерк.':'Сравни время Луми с полем «Отправление» на самом билете.',ok):''}
      ${ok&&!n?button('next','Проверить второй билет '+icon('arrow',17),'primary'):''}
      ${n?button('first','К первому билету','inline'):''}`,id=>{
        if(['next','first'].includes(id)){
          d.second=id==='next'
          delete d.pick
        }else{
          d.pick=+id
          if(!n&&d.pick===0)d.firstSolved=true
          if(n&&d.pick===2&&d.firstSolved){finish();award('missing')}
        }
        save()
        paint()
      })
  }
  paint()
}

function shelf(result,corpus=stories){
  return `<div class="shelf">${corpus.map((s,i)=>{
    const hit=result.matches.find(m=>m.i===i)
    if(!hit)return `<div class="omitted">${safe(s)}</div>`
    const parts=s.split(' ')
    const from=hit.j-result.tail.length
    return `<div>${parts.map((w,j)=>j===hit.j?`<strong>${safe(w)}</strong>`:j>=from&&j<hit.j?`<mark>${safe(w)}</mark>`:safe(w)).join(' ')}</div>`
  }).join('')}</div>`
}
function distribution(result,order){
  const variants=order?order.map(text=>result.variants.find(v=>v.text===text)||{text,count:0,p:0}):result.variants
  return `<div class="distribution">${variants.map(({text,p,count})=>`<div><b>${safe(text)}</b><span class="meter"><i style="width:${p*100}%"></i></span><span>${count} из ${result.matches.length}</span></div>`).join('')}</div>`
}
function predict({root,d,finish,save}){
  const start='Вратарь ловит', r=countNext(start,1)
  if(!Array.isArray(d.draws)||d.draws.length!==r.variants.length||!d.draws.every(Number.isSafeInteger))d.draws=r.variants.map(()=>0)
  function drawHistory(){
    const tally=r.variants.map((v,i)=>`${v.text} — ${d.draws[i]}`).join(', ')
    const match=r.matches[d.last]
    const last=match?`«${safe(stories[match.i])}»<br>За все попытки · ${tally}.`:'Каждый раз возвращаем рассказ на полку.'
    return `<div class="sampling">${button('draw',icon('shuffle',16)+' Вытянуть рассказ','secondary')}
      <span class="small" role="status">${last}</span></div>`
  }
  function paint(){
    redraw(root,`<p>Ты начинаешь рассказ о матче. Выбери слово, которое кажется тебе самым подходящим.</p>
      <div class="board"><div class="sentence">${start} <mark>${['мяч','мышь'][d.pick]??'…'}</mark></div>
        ${row(['мяч','мышь'],d.pick)}</div>
      ${d.pick!=null?`<p><b>${d.pick===0?'Почему же у Луми на первом месте мышь?':'Луми тоже выбрал мышь. Почему?'}</b> Ему показали только последнее слово. Сосчитай, что идёт после «ловит» в этих рассказах.</p>
      ${shelf(r)}${distribution(r)}
      ${explain('Представь, что мы вытягиваем один из шести рассказов наугад. Шанс получить «мышь» — 4 из 6. Такой шанс называют <b>вероятностью</b>. При нескольких попытках результат может отличаться от этой доли.',true)}
      ${drawHistory()}`:says('Я попробую продолжить ту же фразу по шести коротким рассказам. Сначала твой ход.','thinking')}`,id=>{
      if(id==='draw'){
        d.last=Math.floor(Math.random()*r.matches.length)
        d.draws[r.variants.findIndex(v=>v.text===r.matches[d.last].token)]++
      }else d.pick=+id
      finish()
      save()
      paint()
    })
  }
  paint()
}
function context({root,d,finish,save}){
  function paint(){
    const two=d.width===2
    const r=countNext('Вратарь ловит',two?2:1)
    redraw(root,`<p>После «ловит» в шести рассказах четыре раза идёт «мышь» и два раза «мяч». Открой Луми ещё одно слово. Изменится ли самый частый ответ?</p>
      <div class="board lens"><div class="sentence"><span class="${two?'':'covered'}">Вратарь</span> ловит …</div>
        ${row(['Одно слово','Два слова'],Number(two),'see')}
        ${distribution(r,['мышь','мяч'])}</div>
      ${shelf(r)}
      ${d.tried&&two?`<p><b>Почему мяч вышел вперёд при двух словах?</b></p>
        ${row(['Мы добавили рассказ','Мы отобрали другие строки'],d.answer,'reply')}
        ${d.answer!=null?explain(d.answer===1?'Рассказы остались прежними. По двум словам подошли только истории про вратаря. Слова вокруг пропуска дают подсказки. Это <b>контекст</b>.':'Новых строк нет. Сравни, какие из шести строк выделены при одном и двух словах.',d.answer===1):''}`:''}`,id=>{
        if(id.startsWith('see')){d.width=1+Number(id.at(-1));if(d.width===2)d.tried=true}
        else{d.answer=Number(id.at(-1));if(d.answer===1)finish()}
        save()
        paint()
      })
  }
  paint()
}
function generate({root,d,finish,save,award}){
  if(!Array.isArray(d.sequence))d.sequence=[]
  if(!Array.isArray(d.history))d.history=[]
  function paint(){
    const words=['Вратарь','ловит',...d.sequence]
    const ended=words.at(-1)===storyEnd
    const sentence=words.join(' ').replace(' .','.')
    const r=countNext(words.join(' '),2)
    const before=words.slice(0,-2).join(' ')
    const after=words.slice(-2).join(' ')
    redraw(root,`<p>Выбирай продолжение сам или тяни наугад одну из подходящих строк. После каждого хода ищем новую пару последних слов.</p>
      <div class="board">
        <div class="sentence" aria-live="polite">${ended?safe(sentence):`${safe(before)} <mark>${safe(after)}</mark> …`}</div>
        ${ended?'':`<div class="choices">${r.variants.map((v,i)=>button(i,(v.text==='.'?'Поставить точку':safe(v.text))+' <small>'+v.count+' из '+r.matches.length+'</small>')).join('')}
          ${r.variants.length>1?button('draw',icon('shuffle',17)+' Наугад','inline'):''}</div>`}
        <div class="actions">${d.sequence.length?button('undo',icon('back',16)+' Убрать последнее','inline'):'<span class="small">Начни со слова «мяч».</span>'}
        ${d.sequence.length?button('restart',ended?'Другая концовка':'С начала фразы','secondary'):''}</div></div>
      ${ended?explain('Выбранное слово изменило следующий выбор. Большая языковая модель (<b>LLM</b>) тоже пишет шаг за шагом. Шансы она вычисляет с помощью обученной сети. За шаг добавляется кусочек текста — <b>токен</b>. Это может быть часть слова или знак.',true):
        `<p class="small">Подошло строк — ${r.matches.length}. Ярче выделен следующий выбор.</p>${shelf(r,stories.map(s=>s+' .'))}`}
      ${d.history.length?`<div class="past"><b>${d.history.length===1?'Испытание · найди вторую концовку':'Обе концовки найдены'}</b>${d.history.map(t=>`<p>${safe(t)}</p>`).join('')}</div>`:''}`,id=>{
        if(id==='undo')d.sequence.pop()
        else if(id==='restart')d.sequence=[]
        else{
          const next=id==='draw'?pickNext(r):r.variants[+id].text
          d.sequence.push(next)
          if(next===storyEnd){
            const final=words.join(' ')+'.'
            if(!d.history.includes(final))d.history.push(final)
            finish()
            if(d.history.length===2)award('branches')
          }
        }
        save()
        paint()
      })
  }
  paint()
}
const picnic=['Маша берёт воду','Петя берёт воду','Коля берёт воду','Даша берёт зонт']
function transfer({root,d,finish,save}){
  function paint(){
    const r=countNext('Даша берёт',2,picnic)
    redraw(root,`<p>Перед нами новая полка с примерами. На этот раз Луми видит оба слова. Чем он продолжит «Даша берёт…»?</p>
      ${d.pick==null?`<div class="shelf">${picnic.map(s=>`<div>${s}</div>`).join('')}</div>`:shelf(r,picnic)}
      ${row(['воду','зонт'],d.pick,'word')}
      ${d.pick===0?explain('Вода лидирует после «берёт». Проверь, сколько из этих строк начинается с «Даша».'):''}
      ${d.pick===1?`<div class="board">${distribution(r)}<p>В единственной подходящей строке — зонт. Значит, Даша <b>всегда</b> берёт зонт?</p>
        ${row(['Да, получилось 100%','Нет, есть всего один пример'],d.test,'test')}</div>
        ${d.test!=null?explain(d.test===1?'Даже 100% на маленькой полке описывают только её примеры. Завтра Даша вполне может взять воду.':'Счётчик видел Дашу только один раз. Что мы знаем о других днях?',d.test===1):''}`:''}`,id=>{
          if(id.startsWith('word'))d.pick=Number(id.at(-1))
          else{d.test=Number(id.at(-1));if(d.test===1)finish()}
          save()
          paint()
        })
  }
  paint()
}

const dockLabels=['Ни одного','Только слева','Только справа','Оба']
const signed=n=>n<0?'−'+Math.abs(n):n>0?'+'+n:'0'
const validPair=(a,fallback)=>Array.isArray(a)&&a.length===2&&a.every(v=>weightsRange.includes(v))?a:fallback
const selectedCase=d=>Number.isInteger(d.slot)&&cases[d.slot]?d.slot:1
function sliders(w){
  return `<div class="weights">${['Слева','Справа'].map((title,i)=>`<label>${title} <output>${signed(w[i])}</output>
    <input type="range" min="-2" max="2" step="1" value="${w[i]}" aria-label="Вес ${i?'справа':'слева'}"></label>`).join('')}</div>`
}
function wiring(slot,w,network=false,connected=false){
  const pair=cases[slot]
  const calc=network?fleet(pair,w):null
  const top=network?calc.left:unit(pair,w)
  const final=network?unit([top.on,connected?calc.right.on:0],[1,1]):top
  const line=(x,y,X,Y,value,open=false)=>{
    const stroke=open?'var(--line)':value<0?'var(--rose)':value?'var(--accent)':'var(--line)'
    const path=`M${x} ${y} C${(x+X)/2} ${y} ${(x+X)/2} ${Y} ${X} ${Y}`
    const flow=value&&!open?`<path d="${path}" class="signal-trace${x>200?' output':''}" pathLength="100" fill="none"/>`:''
    return `<path d="${path}" opacity="${open ? .65 : 1}" stroke="${stroke}" stroke-width="${3+Math.abs(value)*2}" stroke-dasharray="${open?'7 7':'none'}" fill="none"/>${flow}`
  }
  const dot=(x,y,text,active,small=false)=>`<circle cx="${x}" cy="${y}" r="${small?19:25}" fill="${active?'var(--brand)':'var(--paper)'}" stroke="${active?'var(--brand)':'var(--line)'}" stroke-width="3"/>
    <text x="${x}" y="${y+6}" font-weight="660" fill="${active?'white':'var(--ink)'}">${text}</text>`
  const lamp=`<g transform="translate(397 75)">
    ${final.on?'<circle r="38" fill="#ffdb735c"/><path d="M-34-22-49-30M-37-4H-53M34-22 49-30M37-4H53M0-37V-49" stroke="#ffb336" stroke-width="4" stroke-linecap="round"/>':''}
    <path d="M-23 37-16-9H16L23 37Z" fill="#ff8051"/>
    <path d="M-20 19-18 6H18L20 19Z" fill="white"/>
    <rect x="-19" y="-18" width="38" height="20" rx="3" stroke="#414774" stroke-width="4" fill="${final.on?'#ffe559':'#9eabc6'}"/>
    <path d="M-26-19 0-35 26-19Z" fill="#6155e5"/>
    <rect x="-27" y="33" width="54" height="6" rx="3" fill="#414774"/></g>`
  const paths=network?
    line(112,35,247,35,top.parts[0])+line(112,115,247,35,top.parts[1])+
    line(112,35,247,115,calc.right.parts[0])+line(112,115,247,115,calc.right.parts[1])+
    line(247,35,366,70,top.on)+line(247,115,366,77,connected?calc.right.on:0,!connected):
    line(112,35,262,75,top.parts[0])+line(112,115,262,75,top.parts[1])+line(262,75,365,75,top.on)
  const info=network?
    `А даёт ${top.on}. У Б сумма ${signed(calc.right.parts[0])} и ${signed(calc.right.parts[1])} равна ${calc.right.sum}. Б даёт ${calc.right.on}${connected?'.':', но пока отключён.'}`:
    `Слева ${pair[0]} × (${signed(w[0])}) даёт ${signed(top.parts[0])}. Справа ${pair[1]} × (${signed(w[1])}) даёт ${signed(top.parts[1])}.`
  return `<svg class="circuit" viewBox="0 0 452 154" aria-hidden="true" font-size="17" text-anchor="middle" fill="var(--text)">
    ${paths}
    <text x="40" y="41">Слева</text><text x="40" y="121">Справа</text>
    ${dot(112,35,pair[0],pair[0],true)}${dot(112,115,pair[1],pair[1],true)}
    ${network?`${dot(247,35,top.on,top.on,true)}${dot(247,115,calc.right.on,calc.right.on,true)}
      <text x="293" y="25">А</text><text x="293" y="140">Б</text>`:
      `<text x="184" y="28">вклад ${signed(top.parts[0])}</text><text x="184" y="131">вклад ${signed(top.parts[1])}</text>
      ${dot(262,75,top.sum,top.on)}<text x="262" y="119">сумма</text>`}
    ${lamp}<text x="397" y="140">${final.on?'Свет':'Темно'}</text></svg>
    <div class="equation" aria-live="polite"><span>${info}</span><strong class="${final.on?'lit':''}">Сумма ${final.sum} · ${final.on?'горит':'темно'}</strong></div>`
}
function testBoard(predictions,goal){
  return `<div class="truth">${predictions.map((a,i)=>`<div class="${a===goal[i]?'right':'miss'}">${icon(a===goal[i]?'check':'close',16)}
    <b>${dockLabels[i]}</b><span>${a?'Свет':'Темно'}${a===goal[i]?'':goal[i]?' · нужен свет':' · нужен мрак'}</span></div>`).join('')}</div>`
}
function signal({root,d,finish,save,award}){
  if(!Array.isArray(d.checked))d.checked=[]
  function paint(){
    const n=selectedCase(d)
    redraw(root,`<p>У маяка один корабль слева. Корабль слева добавляет 1, а справа вычитает 1. Маяк светит при сумме от 1. Что будет, если справа появится второй корабль?</p>
      ${row(['Станет ярче','Свет погаснет','Ничего не изменится'],d.guess,'guess')}
      ${d.guess!=null?`<div class="board">
        <p class="small">Выбери расположение кораблей. 1 означает «есть корабль», 0 — «нет».</p>
        ${row(dockLabels,n,'dock')}${wiring(n,[1,-1])}</div>
        ${explain(d.checked.includes(3)?(d.guess===1?'Твой прогноз совпал. ':'Проверь, почему свет погас. ')+
          'Когда есть оба корабля, +1 и −1 дают ноль. Число, на которое умножается каждый сигнал, называется <b>весом</b>. У выключенного входа вклад всегда нулевой.':
          'Теперь включи оба сигнала. Если канал пуст, он ничего не добавляет.',d.checked.includes(3))}
        <p class="small">Дополнительное испытание · проверь все положения кораблей. Проверено ${d.checked.length} из 4.</p>`:''}`,id=>{
          if(id.startsWith('guess')){d.guess=+id.at(-1);d.slot=1}
          else d.slot=+id.at(-1)
          if(!d.checked.includes(d.slot))d.checked.push(d.slot)
          if(d.checked.includes(3))finish()
          if(d.checked.length===4)award('all')
          save()
          paint()
        })
  }
  paint()
}

// Keep range elements mounted while dragging. Only the diagram and results change.
function rig({root,d,save,finish,award,remember},mode){
  const network=mode==='network', impossible=mode==='limit'
  const goal=network||impossible?exclusive:singleLeft
  d.weights=validPair(d.weights,network?[0,1]:[1,1])
  d.slot=network&&d.slot==null?2:selectedCase(d)
  const intro=network?'Зажги маяк, когда корабль ровно один. Верхний узел А замечает одиночный корабль слева. Настрой Б на одиночный корабль справа и подключи его. Для света хватит единицы от любого узла.':
    impossible?'Новое правило. Свет нужен при одном корабле с любой стороны, а при двух он должен погаснуть. Хватит ли одного нейрона? На схеме он выглядит как узел с числом.':
    'Зажги маяк, только когда есть один корабль слева. Подбери два веса. Каждый корабль добавляет свой вес к сумме. Для света нужна сумма от 1.'
  function start(){
    root.innerHTML=`<p>${intro}</p>
      ${impossible?row(['Одного хватит','Нужен ещё узел'],d.guess,'guess'):''}
      <div class="board rig">
        ${row(dockLabels,d.slot,'slot')}
        <div class="drawing"></div>
        ${network?'<b>Веса узла Б</b>':''}
        ${sliders(d.weights)}
        <div class="actions">
          ${network?button('connect',d.connected?'Отключить узел Б':'Подключить узел Б','secondary'):''}
          ${button('test',impossible?'Проверить 25 пар':network?'Проверить сеть':'Проверить 4 случая','primary')}
        </div>
      </div><div class="results"></div>`
    root.querySelectorAll('[data-do]').forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.do
      if(id==='connect'){
        d.connected=!d.connected
        btn.textContent=d.connected?'Отключить узел Б':'Подключить узел Б'
        d.tested=false
      }else if(id==='test'){
        if(impossible&&d.guess==null){
          d.pending=true
          refresh()
          reveal(root.querySelector('.results'))
          return
        }
        d.tested=true
        if(!impossible&&matches()===4){
          if(network)remember(d.weights)
          finish()
        }
      }else if(id.startsWith('slot'))d.slot=+id.at(-1)
      else{d.guess=+id.at(-1);d.pending=false}
      refresh()
      if(id==='test')reveal(root.querySelector('.results'))
    })
    root.querySelectorAll('input').forEach((input,i)=>input.oninput=()=>{
      d.weights[i]=input.valueAsNumber
      if(!impossible)d.tested=false
      refresh()
    })
    refresh()
  }
  function calculate(pair){
    if(!network)return unit(pair,d.weights).on
    const {left,right}=fleet(pair,d.weights)
    return unit([left.on,d.connected?right.on:0],[1,1]).on
  }
  function matches(){return cases.filter((pair,i)=>calculate(pair)===goal[i]).length}
  function refresh(){
    save()
    root.querySelectorAll('[data-do^="slot"]').forEach((b,i)=>b.setAttribute('aria-pressed',i===d.slot))
    root.querySelectorAll('[data-do^="guess"]').forEach((b,i)=>b.setAttribute('aria-pressed',i===d.guess))
    root.querySelectorAll('output').forEach((out,i)=>out.textContent=signed(d.weights[i]))
    root.querySelector('.drawing').innerHTML=wiring(d.slot,d.weights,network,d.connected)
    const results=root.querySelector('.results')
    if(!d.tested){
      results.innerHTML=d.pending?explain('Сначала сделай предположение. Можно ошибиться и проверить его.'):
        `<p class="small">${network?'Верхний узел А · веса +1 и −1. Каждый узел выдаёт 1 при сумме от 1, иначе 0. Веса на выходе равны +1.':impossible?'Порог равен 1. Перед перебором можешь попробовать свои настройки.':'Попробуй менять вес при выключенном входе. Сравни с тем, что происходит при включённом.'}</p>`
      return
    }
    const outputs=cases.map(calculate)
    const table=testBoard(outputs,goal)
    if(impossible){
      const pairs=combinations(goal)
      const found=pairs.filter(c=>c.ok)
      results.innerHTML=table+`<p><b>Подошло пар весов — ${found.length} из ${pairs.length}.</b></p>`+
        `<p>Лампу должен зажечь любой из двух кораблей. Значит, каждый по отдельности даёт хотя бы 1. Какую сумму они дадут вместе?</p>`+
        row(['0','1','Хотя бы 2'],d.reason,'reason')+
        (d.reason==null?'':explain(d.reason===2?'Даже при самых маленьких подходящих весах получится 1 + 1 = 2. Лампа продолжит гореть, а нам нужна темнота. Одного такого нейрона мало. Соединим несколько!':'Нам нужен хотя бы 1 от каждого. Сложи два самых маленьких подходящих числа.',d.reason===2))+
        `<details><summary>Все 25 пар</summary><div class="matrix">${pairs.map(({a,b,output})=>`<span>${signed(a)}, ${signed(b)} → ${output.join('')}</span>`).join('')}</div><p class="small">Порядок сигналов в строке — никого, слева, справа, оба. Для успеха нужно 0110.</p></details>`
      results.querySelectorAll('[data-do^="reason"]').forEach((btn,i)=>btn.onclick=()=>{
        d.reason=i
        if(i===2){finish();award('proof')}
        refresh()
        results.querySelectorAll('[data-do^="reason"]')[i].focus({preventScroll:true})
        reveal(results.querySelector('.feedback'))
      })
      return
    }
    const good=matches()===4
    let result=network?
      'Два узла различают стороны. Третий объединяет их ответы. Узлы на одном этапе образуют <b>слой</b>. Следующий слой использует то, что нашёл предыдущий. Так можно собрать сложное правило из простых. В языковой модели слои обрабатывают числа, обозначающие части текста. По результату модель оценивает шансы продолжений.':
      'Ты настроил <b>искусственный нейрон</b>. Он умножил каждый вход на его вес, сложил результаты и сравнил сумму с порогом. Настраиваемые числа, такие как веса, называют <b>параметрами</b>. При обучении их меняет программа. С живой клеткой нейрон роднит лишь идея передачи сигнала.'
    if(!good){
      const mismatch=outputs.findIndex((value,i)=>value!==goal[i])
      result=network&&!d.connected?'Сигнал Б пока не доходит до лампы. Подключи его и проверь ещё раз.':
        network?`Проверь случай «${dockLabels[mismatch]}». Узел Б должен дать 1, когда есть только правый корабль. Подбери левый вес, который отменяет этот вклад, когда пришли оба.`:
        `Проверь случай «${dockLabels[mismatch]}». ${goal[mismatch]?'Свет нужен, но сумма слишком мала.':'Свет нужно погасить. Попробуй уменьшить вес правого входа.'}`
    }
    results.innerHTML=table+explain(`<b>${matches()} из 4.</b> ${result}`,good)
  }
  start()
}
function calibrate(ctx){rig(ctx,'left')}
function limits(ctx){rig(ctx,'limit')}
function combine(ctx){rig(ctx,'network')}

function showAbility(key){
  const groups={
    intro:['Мой сеанс в 16:00. Что написано на билете?',['16:00','16:30','Время не указано']],
    words:['Дополни фразу по полке из четырёх примеров.', ['берёт','Даша берёт','Маша берёт']],
    beacon:['Зажги маяк для одного корабля.',dockLabels]
  }
  const [question,choices]=groups[key]
  popup(worlds[key].skill,`<p>${question}</p>${row(choices,0)}<div class="ability" aria-live="polite"></div>`)
  const board=dialog.querySelector('.ability'),buttons=dialog.querySelectorAll('[data-do]')
  function update(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    if(key==='intro')board.innerHTML=says(['Время совпадает с билетом.','Исправляю ответ. На билете 16:30.','Время неизвестно. Уточним его перед выходом.'][i])
    if(key==='words'){
      const r=countNext(choices[i],2,picnic)
      board.innerHTML=distribution(r,['воду','зонт'])+shelf(r,picnic)
    }
    if(key==='beacon'){
      const weights=state.beacon.tuned||[-1,1]
      board.innerHTML=wiring(i,weights,true,true)+'<p class="small">Веса узла Б из твоего решения · '+weights.map(signed).join(' и ')+'</p>'
    }
  }
  buttons.forEach((b,i)=>b.onclick=()=>update(i))
  update(0)
}
