'use strict'
const main=document.querySelector('main')
const dialog=document.querySelector('#dialog')
const storageKey='llmlab.progress.1'
const nLessons=syllabus.length
const pad=n=>String(n).padStart(2,'0')
const urlLesson=n=>`#lesson-${n}`
const validLesson=n=>Number.isInteger(n)&&n>0&&n<=nLessons
const rowLabel=n=>`Урок ${pad(n)}`
const time=m=>`<span class="duration">${icon('clock',16)}${m} мин</span>`
const navLinks=[['course','Курс','course'],['map','Карта знаний','network'],['glossary','Глоссарий','glossary'],['memo','Памятка','memo']]
const warn=()=>document.getElementById('storage-warning').hidden=false
const initial=()=>({done:[],last:0,answers:{},test:[],step:0,finished:false,list:false})
function readState(){
  const restored=initial()
  let raw
  try {
    raw=localStorage.getItem(storageKey)
  } catch {warn();return restored}
  if(!raw)return restored
  let saved
  try {saved=JSON.parse(raw)} catch {return restored}
  if(!saved||typeof saved!=='object')return restored
  if(Array.isArray(saved.done))restored.done=[...new Set(saved.done.filter(validLesson))]
  if(validLesson(saved.last))restored.last=saved.last
  restored.list=saved.list===true
  const validAnswer=(a,q)=>Number.isInteger(a)&&a>=0&&a<q[1].length
  for(const [n,lesson] of Object.entries(lessons)){
    lesson.quiz.forEach((q,i)=>{
      const key=n+'-'+i
      if(validAnswer(saved.answers?.[key],q))restored.answers[key]=saved.answers[key]
    })
  }
  if(Array.isArray(saved.test)){
    for(const [i,q] of exam.entries()){
      if(!validAnswer(saved.test[i],q))break
      restored.test.push(saved.test[i])
    }
  }
  const step=Number.isInteger(saved.step)?saved.step:restored.test.length
  restored.step=Math.max(0,Math.min(step,restored.test.length,exam.length-1))
  restored.finished=saved.finished===true&&restored.test.length===exam.length
  return restored
}
let state=readState()
function save() {
  try {localStorage.setItem(storageKey,JSON.stringify(state))} catch {warn()}
}
function announce(text){document.getElementById('notice').textContent=text}
function setTitle(t){document.title=t+' · LLM Lab'}
function themeControl(){
  const dark=document.documentElement.dataset.theme==='dark'
  const b=document.querySelector('#theme')
  b.innerHTML=icon(dark?'sun':'moon',22)
  b.title=dark?'Включить светлую тему':'Включить тёмную тему'
  b.setAttribute('aria-label',b.title)
}
function updateProgress(){
  const b=document.querySelector('#progress'), n=state.done.length
  b.innerHTML=`<span class="ring" style="--done:${n/nLessons*100}%"></span>${n} из ${nLessons}`
  b.setAttribute('aria-label',`Мой прогресс. Пройдено уроков ${n} из ${nLessons}`)
}
function showDialog(title,content){
  dialog.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="square" aria-label="Закрыть">${icon('close')}</button></div>${content}`
  dialog.querySelector('button').onclick=()=>dialog.close()
  if(!dialog.open)dialog.showModal()
}
function courseLinks(n=0){
  return `<div class="outline">${syllabus.map(([title],i)=>`<a href="${urlLesson(i+1)}" ${i+1===n?'aria-current="page"':''}>
    <span class="num${state.done.includes(i+1)?' done':''}">${state.done.includes(i+1)?icon('check',15):pad(i+1)}</span>${title}</a>`).join('')}
    <a href="#test"><span class="num ${state.finished?'done':''}">${icon(state.finished?'check':'test',16)}</span>Итоговый тест</a></div>`
}
function myProgress(){
  showDialog('Мой прогресс',`<div class="progress-line"><span style="width:${state.done.length/nLessons*100}%"></span></div>
    <p class="small">Пройдено уроков ${state.done.length} из ${nLessons}. ${state.finished?`Результат теста — ${score()} из ${exam.length}.`:`Ответов в тесте — ${state.test.length} из 15.`}</p>
    ${courseLinks()}<button class="text-link reset">${icon('reset',16)} Сбросить прогресс</button>`)
  dialog.querySelector('.reset').onclick=()=>{
    showDialog('Сбросить прогресс?',`<p>Отметки о пройденных уроках, ответы и результат теста удалятся из этого браузера.</p>
      <div class="actions"><button class="secondary cancel">Отмена</button><button class="primary confirm">Сбросить</button></div>`)
    dialog.querySelector('.cancel').onclick=myProgress
    dialog.querySelector('.confirm').onclick=()=>{
      state=initial()
      save()
      dialog.close()
      if(location.hash==='#course')render()
      else location.hash='course'
    }
  }
}

function renderCourse(){
  setTitle('Как работают LLM и AI-агенты')
  const started=validLesson(state.last)||state.done.length>0
  const next=validLesson(state.last)&&!state.done.includes(state.last)?state.last:syllabus.findIndex((_,i)=>!state.done.includes(i+1))+1
  const minutes=syllabus.reduce((t,l)=>t+l[1],0)+10
  const action=next?urlLesson(next):'#test'
  const label=next?(started?'Продолжить курс':'Начать курс'):(state.finished?'Результаты теста':'К итоговому тесту')
  main.innerHTML=`<section class="hero">
    ${cover()}
    <div class="hero-copy">
      <h1>Как работают LLM<br>и <span>AI-агенты</span></h1>
      <p>Интерактивный курс для тех, кто создаёт агентов в&nbsp;Microsoft Copilot Studio</p>
      <div class="facts"><span>${icon('course',18)}10 уроков</span>${time(minutes)}<span>${icon('cursor',18)}12 симуляций</span></div>
      <a class="primary start" href="${action}">${label}${icon('arrow',21)}</a>
    </div>
  </section>
  <div class="section-title"><h2>Программа курса</h2>
    <div class="views" role="group" aria-label="Вид программы">
      <button aria-label="Карточки" title="Карточки">${icon('grid',19)}</button>
      <button aria-label="Список" title="Список">${icon('list',20)}</button>
    </div>
  </div>
  <section class="cards" aria-label="Уроки">${syllabus.map(([title,m],i)=>{
    const n=i+1, done=state.done.includes(n)
    return `<a class="lesson-card tone-${[0,1,2,3,4,0,3,1,0,2][i]}" href="${urlLesson(n)}">
      <div class="card-head"><span class="badge">${rowLabel(n)}</span>${done?`<span class="success">${icon('check',16)} Пройден</span>`:''}</div>
      <h3>${title}</h3>${time(m)}${spot(n)}
      <span class="card-arrow">${icon('arrow',19)}</span></a>`
  }).join('')}
  <a class="test-link" href="#test">${icon('test',28)}<div><h3>Итоговый тест</h3><p>${state.finished?`Результат — ${score()} из 15`:'15 вопросов с разбором ответов · 10 мин'}</p></div>${spot(11)}${icon('arrow',24)}</a></section>`
  const buttons=main.querySelectorAll('.views button')
  function switchView(list){
    main.querySelector('.cards').classList.toggle('as-list',list)
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',Boolean(i)===list))
  }
  buttons.forEach((button,i)=>button.onclick=()=>{
    state.list=Boolean(i)
    save()
    switchView(state.list)
  })
  switchView(state.list)
}

function choices(q,selected){
  return `<div class="choices">${q[1].map((t,i)=>{
    const answered=Number.isInteger(selected)
    const status=answered?(i===q[2]?' correct':i===selected?' wrong':''):''
    return `<button class="choice${status}" aria-pressed="${selected===i}" ${answered?'disabled':''}>
      <span>${status?icon(status===' correct'?'check':'close',17):'АБВГ'[i]}</span>${t}</button>`
  }).join('')}</div>`
}
function feedback(q,a){
  if(!Number.isInteger(a))return ''
  return `<div class="explain ${q[2]===a?'yes':'no'}"><b>${q[2]===a?'Верно.':'Неверно.'}</b> ${q[3]}</div>`
}
function questionBlock(el,q,key,index){
  const a=state.answers[key]
  el.innerHTML=`<h3 tabindex="-1">${index+1}. ${q[0]}</h3>${choices(q,a)}
    <div aria-live="polite">${feedback(q,a)}</div>
    ${Number.isInteger(a)?`<button class="text-link retry">${icon('reset',16)} Ответить ещё раз</button>`:''}`
  el.querySelectorAll('.choice').forEach((b,j)=>b.onclick=()=>{
    state.answers[key]=j
    save()
    questionBlock(el,q,key,index)
    announce(feedbackText(q,j))
    el.querySelector('.retry').focus({preventScroll:true})
  })
  const retry=el.querySelector('.retry')
  if(retry)retry.onclick=()=>{
    delete state.answers[key]
    save()
    questionBlock(el,q,key,index)
    el.querySelector('h3').focus({preventScroll:true})
  }
}
function feedbackText(q,j){return (j===q[2]?'Верно. ':'Неверно. ')+q[3]}
function sourceLinks(keys){
  return `<div class="sources">${keys.map(key=>{
    const [publisher,text,href]=sources[key]
    return `<a href="${href}" target="_blank" rel="noopener noreferrer"><span><small>${publisher}</small>${text}</span>${icon('up',18)}</a>`
  }).join('')}</div>`
}
function renderLesson(n) {
  const l=lessons[n], [title,m]=syllabus[n-1], done=state.done.includes(n)
  state.last=n
  save()
  setTitle(title)
  const next=n===nLessons?'#test':urlLesson(n+1)
  main.innerHTML=`<div class="lesson-shell">
    <aside><a class="back" href="#course">${icon('back',18)}К программе</a>${courseLinks(n)}</aside>
    <article class="lesson">
      <div class="mobile-nav"><a class="back" href="#course">${icon('back',18)}К программе</a><button class="text-link" id="show-menu">${icon('menu',18)}Уроки</button></div>
      <div class="eyebrow">${rowLabel(n)} из ${nLessons} ${time(m)}</div>
      <h1>${title}</h1>
      <p class="lead">${l.question}</p>
      ${l.theory.map(p=>`<p>${p}</p>`).join('')}
      ${l.labs.map(id=>`<section class="lab" data-lab="${id}"></section>`).join('')}
      <details><summary>Подробнее<span> · ${l.detailTitle}</span>${icon('down',18)}</summary><p>${l.detail}</p></details>
      <h2>${l.exampleTitle}</h2><p>${l.example}</p>
      <div class="studio"><h3>${icon('layers')}В Copilot Studio</h3><p>${l.studio}</p></div>
      <h2>Что запомнить</h2><ul class="take">${l.take.map(t=>`<li>${t}</li>`).join('')}</ul>
      ${n===nLessons?`<a class="secondary" href="#memo">${icon('memo')}Памятка разработчика</a>`:''}
      <details><summary>Источники к уроку${icon('down',18)}</summary>${sourceLinks(l.sources)}</details>
      <h2>Самопроверка</h2>${l.quiz.map(()=>'<section class="quiz"></section>').join('')}
      <div class="lesson-actions">
        <a class="back" href="${n>1?urlLesson(n-1):'#course'}">${icon('back',18)}${n>1?'Предыдущий урок':'К программе'}</a>
        <a id="finish" href="${next}" class="primary">${done?'':icon('check',18)}${n===nLessons?(done?'К тесту':'Завершить и перейти к тесту'):(done?'Следующий урок':'Завершить и продолжить')}${icon('arrow',18)}</a>
      </div>
    </article></div>`
  main.querySelectorAll('.lab').forEach(el=>mountLab(el.dataset.lab,el))
  main.querySelectorAll('.quiz').forEach((el,i)=>questionBlock(el,l.quiz[i],`${n}-${i}`,i))
  main.querySelector('#finish').onclick=()=>{
    if(!state.done.includes(n))state.done.push(n)
    save()
    updateProgress()
  }
  main.querySelector('#show-menu').onclick=()=>showDialog('Программа курса',courseLinks(n))
}

function render(){
  if(dialog.open)dialog.close()
  const route=location.hash.slice(1)
  const n=/^lesson-(\d+)$/.exec(route)
  const section=route.split('-')[0]
  const nav=navLinks.some(([k])=>k===section)?section:section==='sources'?'memo':'course'
  document.querySelector('#nav').innerHTML=navLinks.map(([k,t,i])=>`<a href="#${k}" ${k===nav?'aria-current="page"':''}>${icon(i,19)}${t}</a>`).join('')
  if(n&&validLesson(+n[1]))renderLesson(+n[1])
  else if(['map','glossary','test','memo','sources'].includes(section))renderResource(section,route)
  else renderCourse()
  updateProgress()
  main.focus({preventScroll:true})
  window.scrollTo(0,0)
}
document.querySelector('#theme').onclick=()=>{
  document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark'
  themeControl()
  try {localStorage.setItem('llmlab.theme',document.documentElement.dataset.theme)} catch {warn()}
}
document.querySelector('#progress').onclick=myProgress
dialog.addEventListener('click',e=>{
  if(e.target.closest('a'))dialog.close()
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  }
})
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus()}
window.addEventListener('hashchange',render)
themeControl()
render()
