'use strict'

const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const progressKey='llmlab.progress.2'
const atlas=[
  ['Язык','Пролог и миры 1–2',['intro','words','tokens']],
  ['Нейросети','Миры 3–5',['vectors','beacon','attention']],
  ['Ответы','Миры 6–8',['training','generation','errors']],
  ['Агенты','Миры 9–10 и финал',['library','agent','trip']],
  ['ИИ в\u00a0жизни','Миры 11–13',['ask','safety','senses']]
]
const keys=atlas.flatMap(group=>group[2])
const worlds={
  intro:{name:'Знакомство с Луми',icon:'spark',skill:'Проверка ответа',use:'Сверяю ответ с тем, что можно проверить.'},
  words:{name:'Секрет следующего слова',icon:'chat',skill:'Продолжение фразы',use:'Подбираю продолжение по похожим примерам.'},
  tokens:{name:'Как компьютер видит слова',icon:'text',skill:'Разбор текста',use:'Перевожу текст в цепочку номеров и обратно.'},
  vectors:{name:'Где живёт смысл',icon:'map',skill:'Поиск похожего',use:'Сравниваю объекты по нескольким признакам.'},
  beacon:{name:'Как устроен нейрон',icon:'network',skill:'Различение сигналов',use:'Включаю маяк, когда пришёл ровно один сигнал.'},
  attention:{name:'Как учесть контекст',icon:'target',skill:'Уточнение связей',use:'Выбираю подсказки из соседних слов.'},
  training:{name:'Как обучают ИИ',icon:'lines',skill:'Обучение на примерах',use:'Проверяю настройку на новых примерах.'},
  generation:{name:'Как рождается ответ',icon:'shuffle',skill:'Управление генерацией',use:'Меняю разброс вариантов и слежу за длиной ответа.'},
  errors:{name:'Почему ИИ ошибается',icon:'lens',skill:'Диагностика',use:'Проверяю причину ошибки на другом примере.'},
  library:{name:'Внешние знания',icon:'book',skill:'Ответ по документу',use:'Нахожу правило и проверяю основание ответа.'},
  agent:{name:'От модели к агенту',icon:'bot',skill:'Работа с инструментами',use:'Вызываю инструменты и проверяю результат.'},
  trip:{name:'Путешествие с Луми',icon:'ship',skill:'Согласование плана',use:'Учитываю ограничения и прошу разрешение на запись.'},
  ask:{name:'Как просить ИИ',icon:'pen',skill:'Ясная просьба',use:'Проверяю просьбу на нескольких разных сообщениях.'},
  safety:{name:'Безопасность и честность',icon:'shield',skill:'Осторожная помощь',use:'Беру только нужные права и спрашиваю перед действием.'},
  senses:{name:'Думать, видеть, слышать',icon:'eye',skill:'Внимательный взгляд',use:'Описываю фото и сверяю с ним каждую фразу.'}
}
// The numbers skip the prologue and the finale.
const numbered=keys.filter(k=>!['intro','trip'].includes(k))
keys.forEach(k=>{
  worlds[k].label=k==='intro'?'Пролог':k==='trip'?'Финал':`Мир ${numbered.indexOf(k)+1}`
  worlds[k].steps=scenes[k].length
})
const depths={basic:['book','Понять'],inside:['lens','Заглянуть внутрь'],practice:['bag','Применить на практике']}
function loadData(key){
  let saved
  try{saved=localStorage.getItem(key)}catch{warn()}
  if(key==='llmlab.theme')return saved
  try{return JSON.parse(saved)}catch{return null}
}
function warn(){document.querySelector('#warning').hidden=false}
const isRecord=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
function fresh(){
  // While dark is null the page follows the system theme. The theme button sets true or false.
  const result={last:'intro',dark:null,bonus:{}}
  for(const key of keys)result[key]={at:0,done:[],trials:{},inside:{},practice:{},check:{}}
  return result
}
function restore(){
  const raw=loadData(progressKey), s=fresh(), oldTheme=loadData('llmlab.theme')
  // index.html repeats this choice before the styles load.
  if(typeof raw?.dark==='boolean')s.dark=raw.dark
  else if(oldTheme)s.dark=oldTheme==='dark'
  if(!isRecord(raw))return s
  if(keys.includes(raw.last))s.last=raw.last
  if(isRecord(raw.bonus))s.bonus=raw.bonus
  for(const key of keys){
    const obj=raw[key], count=worlds[key].steps
    if(!isRecord(obj))continue
    const step=n=>Number.isInteger(n)&&n>=0&&n<count
    if(step(obj.at))s[key].at=obj.at
    if(key==='beacon'&&obj.tuned)s[key].tuned=validPair(obj.tuned,[-1,1])
    if(Array.isArray(obj.done))s[key].done=[...new Set(obj.done.filter(step))]
    for(const prop of ['inside','practice','trials','check'])if(isRecord(obj[prop]))s[key][prop]=obj[prop]
  }
  return s
}
const readProgress=()=>{try{return localStorage.getItem(progressKey)}catch{return null}}
// What this tab last read or wrote. A different value means another tab has saved since.
let stored=readProgress()
let state=restore()
// The experiment on screen, and a way to redraw whatever shows progress there.
let opened=null,refresh=null
const old=loadData('llmlab.progress.1')
const oldLessons=Array.isArray(old?.done)?[...new Set(old.done.filter(n=>Number.isInteger(n)&&n>=1&&n<=10))]:[]
function save(){
  try{
    const raw=JSON.stringify(state)
    localStorage.setItem(progressKey,raw)
    stored=raw
  }catch{warn()}
}
// Take progress saved by another tab before this one writes again and erases it.
// The open experiment keeps its own answers, because its controls hold that object.
function sync(){
  const raw=readProgress()
  if(!raw||raw===stored)return
  stored=raw
  const next=restore()
  if(opened){
    const {key,step,level}=opened
    next[key].at=step
    if(level==='basic')next[key].trials[step]=state[key].trials[step]
    else{
      // Every tab has its own answers, but the best result is shared, like passed experiments.
      if(level==='check')state[key].check.best=next[key].check.best
      next[key][level]=state[key][level]
    }
  }
  for(const k of keys){
    delete state[k].tuned
    Object.assign(state[k],next[k])
  }
  state.bonus=next.bonus
  state.dark=next.dark
  theme()
  statusCount()
  refresh?.()
}
const complete=k=>state[k].done.length===worlds[k].steps
const countSkills=()=>keys.filter(complete).length
// The best result of the check after an island, or null before the first one.
const checked=k=>checks.has(k)&&Number.isInteger(state[k].check.best)?`${state[k].check.best}/${checks.size}`:null
const nextMissing=k=>Array.from({length:worlds[k].steps},(_,i)=>i).find(i=>!state[k].done.includes(i))
const route=(k,step=state[k].at,level='basic')=>`#${k}/${step+1}${level==='basic'?'':'/'+level}`
function nextRoute(){
  const k=!complete(state.last)?state.last:keys.find(k=>!complete(k))
  return k?route(k,state[k].done.includes(state[k].at)?nextMissing(k):state[k].at):'#helper'
}
function announce(text){document.querySelector('#notice').textContent=text}
const systemDark=matchMedia('(prefers-color-scheme: dark)')
const isDark=()=>state.dark??systemDark.matches
function theme(){
  const dark=isDark()
  document.documentElement.dataset.theme=dark?'dark':'light'
  const b=document.querySelector('#theme')
  b.title=dark?'Светлая тема':'Тёмная тема'
  b.setAttribute('aria-label',b.title)
  b.innerHTML=icon(dark?'sun':'moon',21)
}
function header(page){
  document.querySelector('nav').innerHTML=[['map','Карта','map'],['theory','Теория','book'],['helper','Мой помощник','bot'],['discoveries','Открытия','gem']].map(([link,name,ico])=>
    `<a href="${link==='theory'?reader.contentsHref():'#'+link}" ${page===link?'aria-current="page"':''}>${icon(ico,19)}${name}</a>`).join('')
  document.querySelector('#menu').innerHTML=icon('menu',21)
  statusCount()
}
function statusCount(){
  const b=document.querySelector('#progress'), n=countSkills()
  b.title=`Открыто умений ${n} из ${keys.length}. Мой прогресс`
  b.setAttribute('aria-label',b.title)
  b.innerHTML=`<span class="ring" style="--fill:${n*100/keys.length}%"></span>${n} из ${keys.length}`
}
function popup(title,body){
  dialog.innerHTML=`<div class="dialog-top"><h2 id="dialog-title">${title}</h2><button class="square" aria-label="Закрыть" data-close>${icon('close')}</button></div>${body}`
  if(!dialog.open)dialog.showModal()
  else dialog.querySelector('[data-close]').focus()
}
function menu(){
  popup('Меню',`<div class="menu-list">
    <a href="#map">${icon('map')}Карта приключения</a>
    <a href="${reader.contentsHref()}">${icon('book')}Теория · оглавление</a>
    <a href="#terms">${icon('text')}Словарь терминов</a>
    <button id="my-steps">${icon('flag')}Мой прогресс</button>
    <button id="about">${icon('info')}Об этом приключении</button>
    <a href="classic.html">${icon('book')}Первая версия курса ${icon('up',16)}</a>
    </div>`)
  dialog.querySelector('#my-steps').onclick=progress
  dialog.querySelector('#about').onclick=()=>popup('О путешествии',`<p>Все острова можно посетить в любом порядке. Сначала сделай предположение, потом измени условия и проверь, что получится. Вкладки «Заглянуть внутрь» и «Применить на практике» необязательны.</p>
    <p>В <a class="inline" href="${reader.contentsHref()}">учебнике</a> можно читать главы по порядку или открыть объяснение из любого опыта. Место чтения запоминается отдельно от заданий.</p>
    <p>Луми — персонаж. Его умения соединяют отдельные задачи в одну историю. Реальные модели собирают и обучают иначе. Здесь работают простые расчёты и подготовленные примеры, без подключения к ИИ.</p>
    <p>Прогресс остаётся в этом браузере. Стрелки клавиатуры меняют ползунки, Tab выбирает элементы, Enter и пробел нажимают кнопки.</p>
    <a class="inline" href="#sources">На чём основаны опыты ${icon('arrow',16)}</a>`)
}
function legacySummary(){
  if(!oldLessons.length&&!old?.last&&!old?.test?.length)return ''
  return `<section class="legacy"><h3>Сохранения первой версии</h3>
    <p>Пройдено уроков ${oldLessons.length} из 10${oldLessons.length?' ('+oldLessons.join(', ')+')':''}. Ответов в тесте — ${Array.isArray(old.test)?Math.min(old.test.length,15):0}. Эти результаты сохранены отдельно.</p>
    ${location.protocol==='file:'?'<p class="small">Браузер может хранить данные каждого файла отдельно. Эта сводка взята из старых сохранений index.html.</p>':''}
    <a class="inline" href="classic.html${oldLessons.length&&Number.isInteger(old.last)&&old.last>0&&old.last<=10?'#lesson-'+old.last:''}">Открыть первый курс ${icon('up',15)}</a></section>`
}
function progress(){
  popup('Мой прогресс',`<p>У Луми ${countSkills()} из ${keys.length} умений. Возвращайся к любому опыту.</p>
    <div class="menu-list progress-menu">${keys.map(k=>`<a href="${route(k,nextMissing(k)??0)}">${icon(complete(k)?'check':worlds[k].icon)}${worlds[k].label} · ${worlds[k].name}<small>${state[k].done.length}/${worlds[k].steps}${checked(k)?' · проверка '+checked(k):''}</small></a>`).join('')}</div>
    ${legacySummary()}<button id="erase" class="inline">${icon('reset',15)} Сбросить приключение</button>`)
  dialog.querySelector('#erase').onclick=()=>{
    popup('Начать заново?',`<p>Удалятся опыты, умения и открытия Луми. Закладка в учебнике, тема и данные первой версии сохранятся.</p>
      <div class="actions"><button class="secondary" data-close>Отмена</button><button class="primary" id="confirm">Начать заново</button></div>`)
    dialog.querySelector('#confirm').onclick=()=>{
      state={...fresh(),dark:state.dark}
      save()
      dialog.close()
      if(location.hash==='#map')render()
      else location.hash='map'
    }
  }
}

function drawMap(){
  const suggested=nextRoute(), target=suggested.slice(1).split('/')[0]
  const suggestedPage=Math.max(0,atlas.findIndex(group=>group[2].includes(target)))
  const requested=Number(location.hash.split('/')[1])-1
  const page=Number.isInteger(requested)&&atlas[requested]?requested:suggestedPage
  const group=atlas[page][2], first=group.find(k=>!complete(k))||group[0]
  const current=page===suggestedPage
  const next=current?suggested:route(first,nextMissing(first)??0)
  const started=keys.some(k=>Object.keys(state[k].trials).length||state[k].done.length)
  const label=!current?`Открыть · ${worlds[first].label}`:countSkills()===keys.length?'Попробовать умения':started?'Продолжить путь':'Начать приключение'
  const greeting=countSkills()===keys.length?'Я готов! Проверим?':started?'Продолжим?':'Привет! Я Луми'
  const chooser=`<div class="regions" aria-label="Части карты" role="navigation">
    ${atlas.map(([name,desc,members],i)=>`<a href="#map/${i+1}" ${i===page?'aria-current="page"':''}>
      <span>${members.every(complete)?icon('check',15):String(i+1).padStart(2,'0')}</span>
      <b>${name}</b><small>${desc}</small>
    </a>`).join('')}
  </div>`
  main.innerHTML=`<div class="sky">${scenery()}</div>
    <div class="land wrap">
    <div class="welcome">
      <div class="hero">
        <div class="kicker">${icon('spark',19)}Интерактивное путешествие</div>
        <h1>Собери свой <em>ИИ<svg viewBox="0 0 124 15" aria-hidden="true"><path d="M3 12Q49-3 121 6Q56 5 4 15Z" fill="currentColor"/></svg></em></h1>
        <p>Узнай, как работает искусственный интеллект. Научи&nbsp;Луми работать с текстом и собери своего агента.</p>
        <div class="journey-actions">
          <a class="primary start" href="${next}">${label}${icon('arrow',22)}</a>
          <a class="secondary read-start" href="${reader.resume()}">${icon('book',19)}Читать теорию</a>
        </div>
      </div>
      <button class="greeting" aria-label="Познакомиться с Луми. ${greeting}">
        <span class="bubble">${greeting}</span>
        ${lumi(countSkills()?'happy':'smile',countSkills())}
        <span class="glint a"></span><span class="glint b"></span><span class="glint c"></span>
      </button>
    </div>
    ${chooser}
    <section class="archipelago${group.length<3?' few':''}" aria-label="Карта приключения">
      <svg class="trail wide" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M166 181C375 180 376 311 585 96S806 180 1040 149"/>
        <path d="M166 181C375 180 376 311 585 96S806 180 1040 149"/>
      </svg>
      <svg class="trail narrow" viewBox="0 0 350 650" preserveAspectRatio="none" aria-hidden="true">
        <path d="M86 95C86 295 257 168 257 330S78 361 89 553"/>
        <path d="M86 95C86 295 257 168 257 330S78 361 89 553"/>
      </svg>
      ${group.map(k=>{
        const w=worlds[k],earned=complete(k),part=state[k].done.length
        return `<a class="destination ${k}" href="${route(k,complete(k)?0:state[k].done.includes(state[k].at)?nextMissing(k):state[k].at)}">
          ${island(k)}
          <span class="placard"><span class="medallion">${icon(earned?'check':w.icon,22)}</span>
            <span><small>${w.label}${earned?checked(k)?' · Проверено '+checked(k):' · Пройдено':part?' · '+part+'/'+w.steps:''}</small><strong>${w.name}</strong></span>
            ${icon('chevron',17)}</span>
          </a>`
      }).join('')}
    </section>
    <p class="map-note">${icon('map',17)} <button class="journey-list">Все острова и прогресс</button><span>·</span> Можно начать с любого</p>
    </div>`
  main.querySelector('.journey-list').onclick=progress
  main.querySelector('.greeting').onclick=()=>popup('Привет, я Луми!',`<div class="hello">${lumi('happy',countSkills())}</div>
    <p>${countSkills()?'Все мои умения можно проверить в мастерской.':'Пока я ничего не умею. Мне дали несколько готовых ответов для проверки. Поможешь найти ошибку?'}</p>
    <div class="actions"><a href="${countSkills()?'#helper':next}" class="primary">${countSkills()?'В мастерскую':'Попробовать'} ${icon('arrow',17)}</a></div>`)
}

const discoveries=[
  ['missing','Заметить пробел','Ты запросил недостающее время, вместо того чтобы угадать его.','Сверь оба билета, включая билет с пропуском.','intro',2],
  ['branches','Два финала','Ты собрал две разные истории с одинаковым началом.','Построй обе фразы после слов «Вратарь ловит».','words',2],
  ['all','Все комбинации','Ты проверил маяк с четырьмя сочетаниями входов.','Попробуй все сочетания кораблей у первого маяка.','beacon',0],
  ['proof','Предел одного узла','Ты объяснил, почему одного узла мало для двух сигналов.','Проверь все 25 пар весов и объясни результат.','beacon',2],
  ['tokens','Ещё короче','Ты предсказал длину сообщения после изменения словаря.','Объедини цифры в сообщении «lighthouse 2026!» и предскажи его длину.','tokens',3],
  ['vectors','Без подсказок','Ты заметил, когда для выбора смысла не хватает контекста.','Убери подсказки у слова «ключ» и проверь, можно ли выбрать значение.','vectors',3],
  ['attention','Двойная проверка','Ты сравнил вклад двух голов внимания.','Отключи по очереди обе головы внимания и собери их вместе.','attention',3],
  ['training','Проверка на новом','Ты обнаружил переобучение на новых примерах.','Сравни раннюю и позднюю версии на отложенных примерах.','training',2],
  ['generation','Развилка','Ты получил два разных текста с одним началом.','В генераторе собери две концовки для одного начала.','generation',1],
  ['errors','Последний пассажир','Ты проверил границу вместимости лодки.','Подбери минимум лодок для 13 и для 12 пассажиров.','errors',3],
  ['library','Без догадки','Ты отделил известный факт от догадки.','Найди место хранения для К-3 и проверь, что известно о К-9.','library',3],
  ['agent','Запасной путь','Ты восстановил пропущенный шаг после отказа.','Проверь, что случится при отключении календаря, и исправь маршрут.','agent',3],
  ['trip','План Б','Ты справился с переносом поездки после изменения прогноза.','Проверь запасной маршрут после смены погоды.','trip',2],
  ['ask','Два точных замечания','Ты исправил ответ всего двумя замечаниями.','Доведи приглашение до нужного вида двумя замечаниями.','ask',3],
  ['safety','Ничего лишнего','Ты с первой проверки убрал из письма все личные данные.','Подготовь письмо Маши так, чтобы первая же проверка не нашла лишнего.','safety',0],
  ['senses','Точный расчёт','Ты с первого запуска подобрал модели и уложился в бюджет.','Распредели три работы между моделями с первого запуска.','senses',3]
].sort((a,b)=>keys.indexOf(a[4])-keys.indexOf(b[4]))
function titleRow(title,description){
  return `<a class="inline" href="#map">${icon('back',17)}Карта</a><h1>${title}</h1><p>${description}</p>`
}
function drawHelper(){
  main.innerHTML=`<div class="page wrap helper">${titleRow('Мой помощник','Открой умения Луми в опытах. Затем проверь, как он справится с твоими примерами.')}
    <div class="workshop"><div class="companion">${lumi(countSkills()?'happy':'smile',countSkills())}<strong>Луми</strong><p>Умений ${countSkills()} из ${keys.length}</p></div>
    <div class="inventory">${keys.map(k=>`<section class="${k}"><span class="medallion">${icon(worlds[k].icon)}</span><div><h2>${worlds[k].skill}</h2>
      <p>${complete(k)?worlds[k].use:worlds[k].name+' · '+state[k].done.length+' из '+worlds[k].steps}</p></div>
      ${complete(k)?`<button class="primary" data-try="${k}">Проверить</button>`:`<a class="secondary" href="${route(k,nextMissing(k))}">На остров ${icon('arrow',16)}</a>`}</section>`).join('')}</div></div>
      <p class="small">Мы соединяем умения в игре. В настоящих системах для обучения модели и подключения инструментов нужны разные процессы.</p></div>`
  main.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.try
    if(!labsByWorld[k])return showAbility(k)
    popup(worlds[k].skill,'<div class="workspace '+k+'"></div>')
    labsByWorld[k].practice({root:dialog.querySelector('.workspace'),d:{},save:()=>{}})
  })
}
function drawDiscoveries(){
  main.innerHTML=`<div class="page wrap">${titleRow('Открытия','Дополнительные испытания. Здесь остаются находки, которые можно повторить и объяснить.')}
    <div class="inventory awards">${discoveries.map(([id,title,desc,task,k,step])=>`<section class="${k}">
      <span class="medallion">${icon(state.bonus[id]?'gem':'target',24)}</span><div><h2>${title}</h2><p>${state.bonus[id]?desc:task}</p></div>
      <a class="inline" href="${route(k,step)}">${state.bonus[id]?'Повторить':'Попробовать'}${icon('arrow',16)}</a></section>`).join('')}</div></div>`
}
function drawSources(){
  const [,key,num,level]=location.hash.slice(1).split('/')
  const back=keys.includes(key)&&Number.isInteger(+num)&&+num>0&&+num<=worlds[key].steps&&Object.hasOwn(depths,level)
    ?route(key,+num-1,level):null
  const refs=Object.values(readingSources)
  main.innerHTML=`<div class="page wrap">${back?`<a class="inline return" href="${back}">${icon('back',17)}Вернуться к опыту</a>`:''}${titleRow('На чём основаны опыты','Все расчёты помощника происходят в браузере. Внешние материалы пригодятся для более глубокого изучения. Русские отмечены, остальные на английском.')}
    <div class="menu-list">${refs.map(([t,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${t}${icon('up',17)}</a>`).join('')}</div>
    <p class="small">Курс можно использовать и изменять, указав автора: Oleg&nbsp;Ritum. Тексты, задания и рисунки доступны по лицензии <a href="https://creativecommons.org/licenses/by/4.0/deed.ru" target="_blank" rel="license noopener noreferrer">CC BY 4.0</a>, код&nbsp;— по лицензии <a href="https://github.com/oritum/LLM-learning/blob/main/LICENSE-CODE" target="_blank" rel="noopener noreferrer">MIT</a>. <a href="https://github.com/oritum/LLM-learning#лицензия" target="_blank" rel="noopener noreferrer">Как указать автора</a></p></div>`
}


function drawWorld(key,step,level){
  const w=worlds[key],s=state[key],mission=scenes[key][step]
  state.last=key
  s.at=step
  if(!isRecord(s.trials[step]))s.trials[step]={}
  save()
  const advanced=level!=='basic'
  opened={key,step,level}
  refresh=advanced?null:nav
  main.innerHTML=`<div class="expedition wrap ${key}">
    <div class="breadcrumbs">
      <a class="inline" href="#map">${icon('back',17)}Карта</a>
      <span>${w.label} <i>·</i> ${w.name}</span>
      <button class="square reset" aria-label="Повторить опыт" title="Повторить опыт">${icon('reset')}</button>
    </div>
    <div class="levels" aria-label="Глубина изучения" role="group">${Object.entries(depths).map(([id,[g,t]])=>`<a href="${route(key,step,id)}"${level===id?' aria-current="page"':''}>${icon(g,17)}${t}</a>`).join('')}</div>
    <section class="station">
      ${advanced?'':`<div class="step-top"><span>Опыт ${step+1} из ${w.steps}</span>
        <div class="steps">${scenes[key].map(([title],i)=>`<a href="${route(key,i)}" aria-label="Опыт ${i+1}. ${title}${s.done.includes(i)?'. Пройден':''}" title="${title}" ${i===step?'aria-current="step"':''} class="${s.done.includes(i)?'passed':''}"></a>`).join('')}${checks.has(key)?`<a href="#${key}/check" class="step-check" aria-label="Проверь себя" title="Проверь себя">${icon('target',18)}</a>`:''}</div>
        <button class="hint" aria-expanded="false" aria-controls="clue">${icon('bulb',17)} Подсказка</button></div>
        <div class="hint-text" id="clue" hidden></div>
        <h1>${mission[0]}</h1>`}
      ${reader.introduction(key,step,level)}
      <div class="workspace"></div>
      ${advanced?'':`<p class="lesson-after" hidden>${theory[key].parts[step].intro}</p>`}
      <div class="status" aria-live="polite"></div>
      <div class="step-footer"></div>
    </section>
    <div class="caption"><span>${icon('info',16)}${advanced?'Учебный опыт. Без подключения к внешним системам.':mission[1]}</span>
      <a href="#sources/${key}/${step+1}/${level}">Источники ${icon('arrow',13)}</a></div>
  </div>`
  const root=main.querySelector('.workspace'), footer=main.querySelector('.step-footer')
  main.querySelector('.reset').onclick=()=>{
    if(advanced)s[level]={}
    else s.trials[step]={}
    save()
    drawWorld(key,step,level)
    announce('Опыт начат заново. Умения сохранены.')
    main.querySelector('.reset').focus({preventScroll:true})
  }
  if(advanced){
    renderDepth(root,key,level,s[level],save)
    footer.innerHTML=`<a class="secondary" href="${route(key,step)}">${icon('back',16)}К основному опыту</a>`
    return
  }
  const hint=main.querySelector('.hint'), hintBody=main.querySelector('.hint-text')
  let hintLevel=0
  hint.onclick=()=>{
    hintLevel=(hintLevel+1)%3
    hintBody.hidden=hintLevel===0
    hintBody.textContent=mission[2][hintLevel-1]||''
    hint.innerHTML=icon('bulb',17)+['Подсказка','Ещё подсказка','Скрыть'][hintLevel]
    hint.setAttribute('aria-expanded',hintLevel>0)
  }
  function nav(){
    const last=step===w.steps-1
    const missed=nextMissing(key)
    const test=last&&missed==null&&checks.has(key)
    const next=test?`#${key}/check`:last?(missed==null||missed===step?'#map':route(key,missed)):route(key,step+1)
    const earned=s.done.includes(step)
    // The summary gives the answer away, so it waits until the experiment is passed.
    main.querySelector('.lesson-after').hidden=!earned
    const label=test?'Проверить себя':last?next==='#map'?'К карте':'К пропущенному опыту':earned?'Дальше':'Пропустить'
    footer.innerHTML=`<a class="inline" href="${step===0?'#map':route(key,step-1)}">${icon('back',16)}${step===0?'Карта':'Назад'}</a>
      ${earned?'<span class="saved">'+icon('check',16)+' Опыт пройден</span>':''}
      <a class="${earned?'primary':'secondary'} advance" href="${next}">${label} ${icon('arrow',17)}</a>`
  }
  function finish(){
    if(s.done.includes(step))return
    s.done.push(step)
    const current=main.querySelectorAll('.steps a')[step]
    current.classList.add('passed')
    current.setAttribute('aria-label',current.getAttribute('aria-label')+'. Пройден')
    save()
    statusCount()
    nav()
    if(complete(key))main.querySelector('.status').insertAdjacentHTML('afterbegin',`<a class="earned" href="#helper">${lumi('happy',countSkills())}<span>Новое умение Луми<strong>${w.skill}</strong></span>${icon('arrow')}</a>`)
    else announce('Опыт пройден')
  }
  function award(id){
    if(state.bonus[id])return
    state.bonus[id]=true
    save()
    const achievement=discoveries.find(([k])=>k===id)
    const toast=document.createElement('a')
    toast.href='#discoveries'
    toast.className='found'
    toast.innerHTML=icon('gem',17)+' Открытие «'+achievement[1]+'»'
    main.querySelector('.status').append(toast)
  }
  nav()
  mission[3]({root,world:s,d:s.trials[step],finish,award,save,remember:pair=>{s.tuned=pair.slice()}})
}

function render(){
  if(dialog.open)dialog.close()
  opened=refresh=null
  if(/^#theory(?:[/?]|$)/.test(location.hash)){
    header('theory')
    main.className='textbook'
    reader.open()
    return
  }
  const [k='map',num,depth]=(location.hash.slice(1)||'map').split('/')
  if(/^(course|test|lesson-\d+|glossary|memo)$/.test(k)){
    location.replace('classic.html#'+k)
    return
  }
  const special={helper:['Мой помощник',drawHelper],discoveries:['Открытия',drawDiscoveries],sources:['Источники',drawSources],terms:['Словарь',reader.terms]}
  const isWorld=keys.includes(k),isPage=Object.hasOwn(special,k)
  header(k==='terms'?'theory':isPage?k:'map')
  main.className=isWorld?'world':isPage?'resource':'map'
  let title='Собери свой ИИ'
  if(isWorld){
    title=worlds[k].name
    if(num==='check'&&checks.has(k)){
      title='Проверь себя · '+title
      drawCheck(k)
    }else{
      const step=Number.isInteger(+num)&&+num>=1&&+num<=worlds[k].steps?+num-1:state[k].at
      drawWorld(k,step,Object.hasOwn(depths,depth)?depth:'basic')
    }
  }else if(isPage){
    title=special[k][0]
    refresh=special[k][1]
    refresh()
  }else{
    refresh=drawMap
    drawMap()
  }
  document.title=title+' · LLM Lab'
  const focusTarget=isWorld?main.querySelector('h1'):main
  focusTarget.tabIndex=-1
  focusTarget.focus({preventScroll:true})
  if(main.classList.contains('map')&&k==='map'&&num){
    main.querySelector('.regions [aria-current]').focus({preventScroll:true})
    if(innerWidth<651)main.querySelector('.regions').scrollIntoView({block:'start'})
    else window.scrollTo(0,0)
  }else window.scrollTo(0,0)
}
document.querySelector('#theme').onclick=()=>{state.dark=!isDark();theme();save()}
systemDark.addEventListener('change',theme)
document.querySelector('#progress').onclick=progress
document.querySelector('#menu').onclick=menu
dialog.addEventListener('click',event=>{
  if(event.target.closest('[data-close],a'))dialog.close()
  if(event.target===dialog){
    const r=dialog.getBoundingClientRect()
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()
  }
})
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus()}
window.addEventListener('hashchange',render)
// A frozen or restored tab can miss the storage event, so check again when it comes back.
for(const type of ['storage','focus','pageshow'])window.addEventListener(type,sync)
document.addEventListener('visibilitychange',sync)
theme()
render()
