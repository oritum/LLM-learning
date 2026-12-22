const labs = {}
function mountLab(id, root) {
  const [title,task,init] = labs[id]
  root.innerHTML = `<div class="lab-tag">${icon('cursor',17)} Учебная симуляция</div>
    <h3>${title}</h3><p class="task">${task}</p><div class="experiment"></div>`
  init(root.querySelector('.experiment'))
}
function options(labels, group, current=0) {
  return `<div class="options" role="group" aria-label="${group}">${labels.map((label,i)=>`<button data-opt="${i}" aria-pressed="${i===current}">${label}</button>`).join('')}</div>`
}
function bindOptions(el,fn) {
  el.querySelectorAll('[data-opt]').forEach(btn=>btn.onclick=()=>{
    for(const b of btn.parentElement.children) b.setAttribute('aria-pressed',b===btn)
    fn(+btn.dataset.opt)
  })
}
function bars(names,values){
  return `<div class="bars">${names.map((name,i)=>`<div><span>${name}</span><div class="bar"><i style="width:${values[i]}%"></i></div><strong>${values[i]}%</strong></div>`).join('')}</div>`
}
function barUpdate(el,values){
  el.querySelectorAll('.bars i').forEach((line,i)=>{
    line.style.width=values[i]+'%'
    line.parentElement.nextElementSibling.textContent=values[i]+'%'
  })
}

labs.predict=['Какое слово будет следующим?',
  'Переключайте подсказки. Сравните три возможных продолжения одной фразы. Вероятности условные, каждое слово здесь считается одним токеном.',el=>{
    const context=['Информации о решении нет.','Руководитель подтвердил поездку.','В бюджете нет средств на поездку.']
    const scores=[[45,20,35],[90,2,8],[9,75,16]]
    const choices=['одобрена','отклонена','получена']
    el.innerHTML=options(['Без подсказки','Есть согласие','Нет бюджета'],'Сведения перед фразой')+`
      <div class="board" aria-live="polite">
        <span class="small"></span><div class="sample">Ваша заявка <mark></mark></div>
        ${bars(choices,scores[0])}
      </div>
      <p class="outcome"></p>`
    function show(i){
      el.querySelector('.small').textContent=context[i]
      el.querySelector('mark').textContent=choices[scores[i].indexOf(Math.max(...scores[i]))]
      barUpdate(el,scores[i])
      el.querySelector('.outcome').textContent=[
        'Показан самый вероятный вариант. Даже при отсутствии сведений он может звучать как факт.',
        'Согласие меняет прогноз. Для сообщения официального статуса всё равно нужна запись в системе.',
        'Нехватка средств делает отказ правдоподобным. Заявка при этом может ещё ждать решения.'
      ][i]
    }
    show(0)
    bindOptions(el,show)
  }]

function escapeHtml(s){
  return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
function wordCount(n,one,few,many){
  return `${n} ${n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many}`
}
labs.tokenize=['Текст под микроскопом','Введите фразу или номер заявки. Здесь действует учебный словарь. Точки обозначают пробелы, числа под фрагментами — условные ID.',el=>{
  const samples=['Заявка на командировку №42','LLM + AI-агент','Приказ TR-42, TR-42']
  el.innerHTML=options(['Заявка','Английский и русский','С кодом'],'Пример текста')+`
    <label>Ваша фраза<input type="text" maxlength="120" autocomplete="off" spellcheck="false"></label>
    <div class="board" aria-live="polite"></div>`
  const input=el.querySelector('input'), box=el.querySelector('.board')
  const dict=['Заяв','ка',' на',' команд','иров','ку',' №','42','LLM',' +',' AI','-','агент','При','каз',' TR',',',' ','ст','ен','ов','пр','ль','ет','от','за','то','ка','ние','ин','ия','по','ый','ер','ла','ро']
  const vocab=[...new Set(dict)].sort((a,b)=>b.length-a.length)
  function split(){
    let text=input.value
    const words=(text.match(/[\p{L}\p{N}]+/gu)||[]).length, parts=[]
    while(text){
      const token=vocab.find(s=>text.startsWith(s))||String.fromCodePoint(text.codePointAt(0))
      const id=vocab.includes(token)?vocab.indexOf(token)+1:token.codePointAt(0)+100
      parts.push(`<span class="token tone-${parts.length%5}"><b>${escapeHtml(token.replaceAll(' ','·'))}</b><small>${id}</small></span>`)
      text=text.slice(token.length)
    }
    box.innerHTML=`<b>${wordCount(words,'слово','слова','слов')} · ${wordCount(parts.length,'токен','токена','токенов')}</b>
      <div class="tokens">${parts.join('')||'Введите текст выше'}</div>`
  }
  input.oninput=()=>{
    el.querySelectorAll('[data-opt]').forEach(b=>b.setAttribute('aria-pressed',false))
    split()
  }
  const pick=i=>{input.value=samples[i];split()}
  bindOptions(el,pick)
  pick(0)
}]

labs.similarity=['Соседи по смыслу','Выберите слово или вопрос и найдите его ближайшего соседа. Расстояния рассчитаны по придуманным координатам на плоскости.',el=>{
  const sets=[
    [['отель',19,22],['гостиница',30,38],['поезд',70,21],['билет',78,42],['оклад',28,65],['зарплата',42,85]],
    [['Оплатят ли отель?',24,14],['Возместят жильё?',31,34],['Купить билет?',76,34],['Цена билета?',74,57],['Дата аванса?',24,65],['Когда аванс?',32,86]]
  ]
  el.innerHTML=options(['Слова','Предложения'],'Тип примеров')+`
    <div class="board"><div class="scatter"></div><p class="outcome" aria-live="polite"></p></div>`
  const chart=el.querySelector('.scatter')
  function draw(set){
    const data=sets[set]
    chart.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/></svg>`+
      data.map(([name,x,y])=>`<button style="left:${x}%;top:${y}%">${name}</button>`).join('')
    const btns=chart.querySelectorAll('button')
    function select(i){
      const [,x,y]=data[i]
      const dist=data.map(([,xx,yy],j)=>i===j?Infinity:Math.hypot(xx-x,yy-y))
      const j=dist.indexOf(Math.min(...dist)),[name,xx,yy]=data[j]
      btns.forEach((b,k)=>{
        b.setAttribute('aria-pressed',i===k)
        b.classList.toggle('neighbor',j===k)
      })
      for(const [attr,value] of Object.entries({x1:x,x2:xx,y1:y,y2:yy}))chart.querySelector('line').setAttribute(attr,value)
      el.querySelector('p').textContent=`Ближе всего к «${data[i][0]}» — «${name}». Расстояние ${Math.round(dist[j])} усл. ед. Меньшее расстояние означает большее сходство в этом примере.`
    }
    btns.forEach((b,i)=>b.onclick=()=>select(i))
    select(0)
  }
  bindOptions(el,draw)
  draw(0)
}]

labs.attention=['Что подсказывает контекст?','Измените конец предложения. Толщина связи показывает условную долю внимания с последней позиции к двум участникам. Другие позиции и головы скрыты.',el=>{
  el.innerHTML=options(['Без окончания','Сдал смену','Получил доступ'],'Продолжение фразы')+`
    <div class="board" aria-live="polite">
      <div>Инженер передал менеджеру пропуск, потому что он <mark></mark></div>
      <svg class="attention" viewBox="0 0 360 169" role="img" aria-label="Связи позиции в конце фразы с двумя участниками">
        <rect x="5" y="5" width="140" height="38" rx="11" fill="var(--sky)"/>
        <rect x="215" y="5" width="140" height="38" rx="11" fill="var(--mint)"/>
        <g font-size="17" text-anchor="middle" fill="var(--text)">
          <text x="75" y="30">Инженер</text><text x="285" y="30">Менеджер</text>
          <path d="M75 43Q75 98 171 122" fill="none" stroke="var(--blue)"/>
          <path d="M285 43Q285 98 189 122" fill="none" stroke="var(--green)"/>
          <text x="42" y="89"></text><text x="318" y="89"></text>
          <rect x="90" y="120" width="180" height="40" rx="11" fill="var(--tint)"/>
          <text x="180" y="146">Конец фразы</text>
        </g>
      </svg>
      <div class="small">Проследите путь через блок Transformer</div>
      <div class="flow" role="group" aria-label="Этап блока Transformer">
        <button>Вход</button>${icon('arrow',16)}<button>Внимание</button>${icon('arrow',16)}<button>Обработка</button>${icon('arrow',16)}<button>Далее</button>
      </div>
      <div class="vector" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
      <div class="layer-note"></div>
    </div><p class="outcome"></p>`
  let ending=0,layer=1
  const stages=el.querySelectorAll('.flow button')
  function showLayer(j){
    layer=j
    stages.forEach((b,k)=>b.setAttribute('aria-pressed',k===j))
    const explanation=[
      'Каждая позиция получает числовое представление. Полоски условно показывают компоненты вектора в конце фразы.',
      'К исходным признакам добавляется информация о других позициях. Смените окончание и сравните связи на схеме выше.',
      'Внутри блока сеть преобразует сочетание признаков на каждой позиции. Полоски отражают изменение одного вектора, без привязки отдельных чисел к словам.',
      'Обновлённый вектор передаётся в следующий блок. После последнего блока из представления в конце фразы получают оценки следующих токенов.'
    ]
    // A qualitative illustration only. Bars have no units or model-specific meaning.
    el.querySelectorAll('.vector i').forEach((bar,k)=>{
      const phase=(k+1)*(j+2)+ending*(k%3+1)
      bar.style.height=(20+Math.round(76*Math.abs(Math.sin(phase))))+'%'
    })
    el.querySelector('.layer-note').textContent=explanation[j]
  }
  stages.forEach((b,j)=>b.onclick=()=>showLayer(j))
  function draw(i){
    ending=i
    showLayer(layer)
    const percent=[51,83,18][i]
    el.querySelector('mark').textContent=['…','закончил свою смену и уходил.','должен был войти в здание.'][i]
    el.querySelectorAll('.attention path').forEach((path,j)=>{
      const p=j?100-percent:percent
      path.style.strokeWidth=p/6
      el.querySelectorAll('.attention text')[j+2].textContent=p+'%'
    })
    el.querySelector('p').textContent=[
      'Оба толкования возможны. Перед выполнением действия задайте уточняющий вопрос.',
      'Уходящий сотрудник, вероятно, передаёт пропуск. В примере усилилась связь с инженером.',
      'Пропуск нужен получателю. Подсказка сместила связь в сторону менеджера.'
    ][i]+' Доли внимания не измеряют вероятность того, к кому относится «он».'
  }
  bindOptions(el,draw)
  draw(0)
}]

labs.training=['Один пример, несколько обновлений','После фразы «Для поездки нужен» в учебном примере стоит «билет». Проследите, как один и тот же пример меняет два веса и прогноз.',el=>{
  el.innerHTML=`<div class="board">
    <div class="small">Продолжение фразы</div>
    <svg role="img" aria-label="Две связи от одного признака с весами" viewBox="0 0 360 136" class="weight-graph">
      <path d="M80 68Q172 68 252 30" stroke="var(--violet)" fill="none"/>
      <path d="M80 68Q172 68 252 106" stroke="#27b99a" fill="none"/>
      <circle cx="70" cy="68" r="31" fill="var(--tint)"/>
      <rect x="249" y="9" width="110" height="42" rx="10" fill="var(--subtle)"/>
      <rect x="249" y="85" width="110" height="42" rx="10" fill="var(--subtle)"/>
      <g fill="var(--text)" font-size="17" text-anchor="middle"><text x="70" y="74">вход</text><text x="303" y="36">билет</text><text x="303" y="112">отчёт</text>
      <text x="168" y="32"></text><text x="168" y="115"></text></g>
    </svg>
    <div aria-live="polite"><b></b>${bars(['билет','отчёт'],[0,0])}</div>
    </div>
    <div class="actions"><button class="primary train">Шаг обучения</button><button class="secondary auto">${icon('play',15)} Авто</button>
    <button class="text-link restart">${icon('reset',16)} Сначала</button></div>
    <p class="outcome"></p>`
  let steps=0,w=-.55,timer
  const one=el.querySelector('.train'), auto=el.querySelector('.auto')
  // Two logits, a unit input, cross-entropy gradient for the first class.
  const p=()=>1/(1+Math.exp(-2*w))
  function pause(){
    clearInterval(timer)
    timer=null
    auto.innerHTML=icon('play',15)+' Авто'
  }
  function draw(){
    const percent=Math.round(100*p())
    el.querySelectorAll('svg text:nth-last-child(-n+2)').forEach((t,i)=>t.textContent=(i?-w:w).toFixed(2).replace('.',','))
    el.querySelectorAll('.weight-graph path').forEach((line,i)=>line.style.strokeWidth=2+11*(i?1-p():p()))
    el.querySelector('b').textContent=`Шаг ${steps} из 8 · вероятность продолжений`
    barUpdate(el,[percent,100-percent])
    el.querySelector('p').textContent=steps===8?'Повторение сделало «билет» вероятнее на этом примере. Чтобы судить об обучении, проверьте другие фразы, которые сеть не видела.':'Числа у линий — веса. Толщина показывает вероятность выбора. Здесь один признак и всего два возможных продолжения.'
    one.disabled=auto.disabled=steps===8
    if(steps===8)pause()
  }
  function step(){
    if(!el.isConnected)return pause()
    w+=.58*(1-p())
    steps++
    draw()
  }
  auto.onclick=()=>{
    if(timer)return pause()
    timer=setInterval(step,850)
    auto.textContent='Пауза'
    step()
  }
  one.onclick=()=>{pause();step()}
  el.querySelector('.restart').onclick=()=>{pause();steps=0;w=-.55;draw()}
  draw()
}]

function range(id,title,min,max,step,value){
  return `<label class="slider" for="${id}"><span>${title}</span><output id="${id}-out" for="${id}">${value}</output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`
}
labs.generate=['Соберите ответ по токенам','Измените температуру и сравните проценты. На каждом шаге нажимайте «Выбрать токен» или укажите вариант сами. В этом словаре один токен соответствует слову или знаку.',el=>{
  el.innerHTML=`<div class="board">
    ${range('temperature','Температура',0,2,.1,1)}
    <div class="small">0 — самый вероятный вариант · 2 — больше разброс</div>
    <div class="sample" aria-live="polite">Ваша заявка <mark>…</mark></div>
    <div class="predictions"></div>
    </div>
    <div class="actions"><button class="primary generate">${icon('spark',17)} Выбрать токен</button>
      <button class="secondary undo">Шаг назад</button><button class="text-link restart">${icon('reset',16)} Сначала</button></div>
    <p class="outcome"></p>`
  const tokens=[],slider=el.querySelector('input'),box=el.querySelector('.predictions')
  const generate=el.querySelector('.generate'),undo=el.querySelector('.undo')
  const endings={
    принята:[['сегодня','вчера','автоматически'],[.63,.26,.11]],
    отклонена:[['вчера','сегодня','повторно'],[.5,.4,.1]],
    ожидает:[['согласования','проверки','подтверждения'],[.58,.29,.13]]
  }
  let words,probs
  function draw(){
    const T=+slider.value,n=tokens.length
    el.querySelector('output').textContent=T.toFixed(1).replace('.',',')
    el.querySelector('mark').textContent=tokens.join(' ').replace(/ ([.!])/,'$1')||'…'
    undo.disabled=!n
    generate.disabled=n===3
    slider.disabled=n===3
    el.querySelector('.outcome').textContent=n===3?'Фраза закончена. Сравните несколько прогонов с другими настройками. Ни один из статусов здесь не проверен в системе.':`Вход — 2 токена. Добавлено — ${n} из 3. Прогноз для следующего шага показан выше.`
    if(n===3){box.innerHTML='<p class="small">Останов по знаку препинания в этой симуляции.</p>';return}
    const [names,base]=n===0?[['принята','отклонена','ожидает'],[.59,.25,.16]]:n===1?endings[tokens[0]]:[['.','!'],[.92,.08]]
    words=names
    const scaled=base.map(p=>T?Math.pow(p,1/T):Number(p===Math.max(...base)))
    probs=scaled.map(x=>x/scaled.reduce((a,b)=>a+b))
    const percentages=probs.map(p=>Math.round(p*100))
    percentages[0]+=100-percentages.reduce((a,b)=>a+b)
    box.innerHTML=bars(words,percentages)
    box.querySelectorAll('strong').forEach((label,i)=>{
      if(T>0 && percentages[i]===0)label.textContent='<1%'
      if(T>0 && percentages[i]===100)label.textContent='>99%'
    })
    box.querySelectorAll('.bars span').forEach((s,i)=>{
      const btn=document.createElement('button')
      btn.textContent=s.textContent
      btn.disabled=probs[i]===0
      btn.onclick=()=>choose(i)
      s.replaceWith(btn)
    })
  }
  function choose(i){tokens.push(words[i]);draw()}
  generate.onclick=()=>{
    let r=Math.random()
    const i=probs.findIndex(p=>(r-=p)<0)
    choose(i<0?words.length-1:i)
  }
  undo.onclick=()=>{tokens.pop();draw()}
  el.querySelector('.restart').onclick=()=>{tokens.length=0;draw()}
  slider.oninput=draw
  draw()
}]

labs.window=['Сколько места осталось для ответа?','В окне 4 000 токенов. Инструкции и вопрос занимают 500. Подберите объём истории и документов так, чтобы поместился и планируемый ответ.',el=>{
  const parts=['Инструкции и вопрос','История','Документы','Ответ']
  el.innerHTML=`<div class="board">
    <strong class="capacity"></strong>
    <div class="meter">${parts.map((_,i)=>`<i class="tone-${i}"></i>`).join('')}</div>
    <div class="legend">${parts.map((s,i)=>`<span class="tone-${i}">${s}</span>`).join('')}</div>
    ${range('history-size','История',0,2400,100,1100)}
    ${range('docs-size','Документы',0,3200,100,1600)}
    ${range('reply-size','Резерв ответа',100,1500,100,600)}
    </div><p class="outcome" aria-live="polite"></p>`
  const inputs=[...el.querySelectorAll('input')]
  function update(){
    const values=[500,...inputs.map(b=>+b.value)],total=values.reduce((a,b)=>a+b)
    el.querySelectorAll('output').forEach((o,i)=>o.value=values[i+1])
    el.querySelectorAll('.meter i').forEach((b,i)=>b.style.width=100*values[i]/4000+'%')
    el.querySelector('.capacity').textContent=`${total.toLocaleString('ru')} из 4 000 токенов`
    el.querySelector('.capacity').classList.toggle('no',total>4000)
    el.querySelector('p').textContent=total>4000?`Не хватает ${total-4000} токенов. Сократите историю, оставьте нужные фрагменты или уменьшите резерв. Реальный сервис может отклонить запрос или сократить содержимое.`:`Свободно ещё ${4000-total}. Это запас при выбранной длине ответа. Модель может закончить ответ раньше.`
  }
  inputs.forEach(input=>input.oninput=update)
  update()
}]

const policy='Проживание в командировке возмещается по чеку в пределах 120 € за ночь.'
const record42='Заявка TR-42 одобрена руководителем. Оплата ещё не проведена.'
function cite(kind){
  return `<button class="citation" data-ref="${kind}">${icon('link',15)}${kind==='rules'?'Регламент, § 4':'Карточка TR-42'}</button>`
}
function citations(el){
  el.querySelectorAll('[data-ref]').forEach(b=>b.onclick=()=>{
    const rules=b.dataset.ref==='rules'
    showDialog(rules?'Регламент командировок':'Заявка TR-42',`
      <div class="small">${rules?'SharePoint · Действующая редакция · § 4':'Система заявок · Статус поездки'}</div>
      <p>${rules?policy:record42}</p><p class="small">Вымышленный источник для учебного сценария.</p>`)
  })
}
labs.audit=['Найдите лишнее утверждение','Командировка длится две ночи. Гостиница стоит 140 € за ночь. Сверьте ответ агента с единственным доступным пунктом и выберите фразу, которую он не подтверждает.',el=>{
  el.innerHTML=`<div class="board"><strong>Регламент · § 4</strong><p>${policy}</p></div>
    <div class="choices">${['Предельная сумма за две ночи — 240 €.','Для возмещения потребуется чек.','Разницу в 40 € автоматически оплатит отдел.'].map((t,i)=>`<button class="choice"><span>${i+1}</span>${t}</button>`).join('')}</div><p class="outcome" aria-live="polite"></p>`
  const buttons=el.querySelectorAll('.choice')
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach((btn,j)=>{
      btn.classList.toggle('correct',i===2&&i===j)
      btn.classList.toggle('wrong',i!==2&&i===j)
    })
    el.querySelector('.outcome').textContent=[
      'Эта фраза обоснована. Две ночи по 120 € дают 240 €. Проверьте, что сказано о превышении.',
      'Чек прямо указан в пункте. Найдите допущение об оплате разницы.',
      'Верно. В тексте нет обещания оплатить превышение. Безопасный ответ — «По § 4 возмещается до 240 € по чеку. Условия оплаты оставшихся 40 € нужно уточнить».'
    ][i]
  })
}]

// A native button for each stage keeps the illustrated route keyboard accessible.
function routePlayer(host,steps,colors=[]){
  host.innerHTML=`<div class="route" role="group" aria-label="Шаги процесса">${steps.map(([name],i)=>`
    <button class="tone-${colors[i]??i%4}" aria-label="Шаг ${i+1}. ${name}">
      <span>${icon(['cursor','network','layers','search','memo','check'][i]||'spark',19)}</span>${name}</button>`).join('')}</div>
    <div class="board stage" aria-live="polite"></div>
    <div class="actions"><button class="secondary prev">${icon('back',17)} Назад</button>
    <button class="primary next"></button></div>`
  const back=host.querySelector('.prev'), next=host.querySelector('.next'), btns=host.querySelectorAll('.route button')
  let cur=0
  function move(i){
    cur=i
    btns.forEach((b,j)=>{
      b.classList.toggle('passed',i>j)
      if(i===j)b.setAttribute('aria-current','step')
      else b.removeAttribute('aria-current')
    })
    const [,title,html]=steps[i]
    host.querySelector('.stage').innerHTML=`<small>Шаг ${i+1} из ${steps.length}</small><h4>${title}</h4>${html}`
    back.disabled=i===0
    next.innerHTML=i===steps.length-1?icon('reset',17)+' Сначала':'Далее '+icon('arrow',18)
    citations(host)
  }
  btns.forEach((b,i)=>b.onclick=()=>move(i))
  back.onclick=()=>move(cur-1)
  next.onclick=()=>move((cur+1)%steps.length)
  move(0)
  return move
}
labs.rag=['От вопроса до цитаты','Сравните способы поиска в вымышленной библиотеке SharePoint. Подсветите любой шаг или пройдите маршрут по порядку. Здесь в контекст попадает только первый результат.',el=>{
  const query='Какой лимит на отель?'
  // Toy vectors in a common plane. Similarity is the cosine to the query [1, 0].
  const docs=[
    ['A','Командировки, § 4',policy,[.98,.2]],
    ['Б','Памятка гостю, § 2','Отель предоставляет гостям бесплатный интернет.',[.52,.86]],
    ['В','Связь, § 1','Лимит расходов на мобильную связь — 15 € в месяц.',[.28,.96]]
  ]
  el.innerHTML=options(['По словам','По смыслу','Гибридный'],'Метод поиска',2)+'<div class="player"></div>'
  function draw(mode,stage){
    const keys=query.toLowerCase().match(/[а-яё]{4,}/g).filter(w=>w!=='какой')
    const list=docs.map(([code,title,body,[x,y]])=>{
      const matches=keys.filter(w=>body.toLowerCase().includes(w)).length
      const vec=x/Math.hypot(x,y)
      return {code,title,body,matches,rank:[matches,vec,.7*vec+.3*matches][mode]}
    })
    const ranked=[...list].sort((a,b)=>b.rank-a.rank)
    const top=ranked[0],found=top.code==='A'
    const method=['Считаем совпадения слов «лимит» и «отель». При равенстве выше тот фрагмент, который шёл раньше в списке.','Сходство посчитано по углу между условными векторами запроса и фрагментов.','В учебном рейтинге у смыслового сходства вес 70%, у совпадений слов — 30%.'][mode]
    const view=routePlayer(el.querySelector('.player'),[ 
      ['Запрос','Что ищем',`<p class="quote">${query}</p><p>Вопрос сотрудника относится к проживанию в командировке. Рассматриваем только доступные ему материалы.</p>`],
      ['Фрагменты','Как устроен подготовленный индекс',`<p>Документы разделили по пунктам заранее. У каждого отрывка сохранили адрес и поисковое представление.</p>${list.map(d=>`<div class="evidence"><b>${d.code} · ${d.title}</b><p>${d.body}</p></div>`).join('')}`],
      ['Поиск','Что нашлось',`<p>${method}</p>${ranked.map(d=>`<div class="rank"><span>${d.code} · ${d.title}</span><b>${d.rank.toLocaleString('ru',{maximumFractionDigits:2})}</b></div>`).join('')}<p class="small">Балл нужен для сортировки. Он не измеряет истинность фрагмента.</p>`],
      ['Контекст','Что получает модель',`<p><b>Правило.</b> Используй только выдержку. Если в ней нет ответа, укажи это.</p><div class="evidence"><b>${top.title}</b><p>${top.body}</p></div><p><b>Вопрос.</b> ${query}</p>`],
      ['Ответ','Что можно подтвердить',found?`<p class="quote">До 120 € за ночь при наличии чека.</p>${cite('rules')}<p>Откройте ссылку и сверьте единицу расчёта. Для сравнения переключитесь на поиск по словам.</p>`:`<p class="quote">В доступной выдержке нет лимита на проживание.</p><p>Точное совпадение вывело наверх памятку про интернет. Смените метод поиска и сравните ответ на этом же шаге.</p>`]
    ],[0,1,1,0,0])
    if(stage>0)view(stage)
  }
  draw(2,0)
  bindOptions(el,i=>{
    const stage=[...el.querySelectorAll('.route button')].findIndex(b=>b.hasAttribute('aria-current'))
    draw(i,stage)
  })
}]

labs.tool=['Вызов инструмента','Измените номер или роль. Сначала подготовьте вызов, затем отдельно запустите его. Учебная система знает две заявки. Сетевых запросов нет.',el=>{
  el.innerHTML=`<div class="form-line">
    <label>Номер<select><option>TR-42</option><option>TR-17</option><option>Не указан</option></select></label>
    <label>Роль<select><option>Владелец заявки</option><option>Другой сотрудник</option></select></label>
    </div><div class="board" aria-live="polite"></div>
    <div class="actions"><button class="primary prepare">Подготовить вызов</button><button class="secondary perform">Выполнить</button></div>`
  const [request,role]=el.querySelectorAll('select'),box=el.querySelector('.board')
  const prep=el.querySelector('.prepare'), perform=el.querySelector('.perform')
  function run(step){
    const missing=request.selectedIndex===2
    const id=request.value, status=id==='TR-42'?'approved':'pending'
    const allowed=role.selectedIndex===0
    const response=allowed?{id,status}:{error:'access_denied'}
    const call={name: 'getTravelStatus',arguments:{requestId:id}}
    box.innerHTML=`<strong>Запрос сотрудника</strong><p>Проверь статус моей заявки ${missing?'':id}</p>`+
      (step===0?'<p class="small">Внешняя система ещё не вызывалась.</p>':missing?'<p>Уточните номер заявки. Без обязательного поля вызов не сформирован.</p>':
      `<div class="evidence"><b>Предложение модели</b><pre>${JSON.stringify(call,null,2)}</pre></div>`+
      (step===1?'<p class="small">Параметры готовы. Проверка доступа происходит на стороне сервиса.</p>':
      `<div class="evidence"><b>Ответ сервиса</b><pre>${JSON.stringify(response,null,2)}</pre></div>
       <p><b>Ответ агента.</b> ${allowed?`Заявка ${id} ${status==='approved'?'одобрена':'на согласовании'}.`:'У меня нет доступа к этой заявке. Проверить статус не удалось.'}</p>`))
    perform.disabled=step!==1||missing
    prep.disabled=step===1&&!missing
    prep.textContent=step===2||step===1&&missing?'Сначала':'Подготовить вызов'
    prep.onclick=()=>run(step===0?1:0)
  }
  request.onchange=role.onchange=()=>run(0)
  perform.onclick=()=>run(2)
  run(0)
}]

labs.orchestrate=['Две части одного ответа','Измените права сотрудника и пройдите схему. Можно перейти прямо на шаг «Ответ». Ссылки открывают учебные копии источников.',el=>{
  el.innerHTML=options(['Оба источника','Нет доступа к файлу','Нет доступа к заявке'],'Права на чтение')+'<div class="player"></div>'
  function display(i){
    const stage=[...el.querySelectorAll('.route button')].findIndex(b=>b.hasAttribute('aria-current'))
    const file=i!==1,record=i!==2
    const move=routePlayer(el.querySelector('.player'),[
      ['Вопрос','Сотрудник вошёл в систему','<p class="quote">Какой лимит на отель и одобрена ли моя поездка TR-42?</p><p>Доступны текст вопроса и удостоверенная личность. Право читать каждый источник проверяется при обращении к нему.</p>'],
      ['План','Оркестратор определяет область','<p>В контекст для выбора входят запрос, инструкция разделять правило и статус, описания тем, инструментов и агентов.</p><div class="evidence"><b>Результат выбора с помощью LLM</b><p>Область — командировки. Номер TR-42 указан, тему «Уточнить номер» можно пропустить.</p></div>'],
      ['Агент','Дочерний агент «Командировки»','<p>Основной агент передаёт задачу получить лимит и проверить одну заявку. Дочернему агенту доступны регламент в SharePoint и коннектор системы заявок.</p><div class="evidence">Ожидаемый результат — правило и его источник, статус и номер, сведения о недоступных данных.</div>'],
      ['Данные','Два обращения с разными правами',`<div class="evidence"><b>Знания · SharePoint</b><p>${file?policy:'Документ недоступен. Выдержки нет.'}</p></div>
        <div class="evidence action"><b>Инструмент · getTravelStatus</b><p>Вход — TR-42. ${record?'Получен статус «Одобрена».':'Сервис отклонил запрос. Статус скрыт.'}</p></div>`],
      ['Контекст','Что вернул дочерний агент',`<p>Для подготовки ответа главному агенту переданы только доступные сведения и результат каждой проверки.</p>
        <div class="evidence"><p>${file?'120 € за ночь по чеку · § 4 регламента':'Лимит неизвестен, нет доступа'}</p><p>${record?'Одобрена · карточка TR-42':'Статус неизвестен, нет доступа'}</p></div>
        <p>Модель получает задачу сформулировать две части раздельно и сохранить ссылки на доступные основания.</p>`],
      ['Ответ','Ответ сотруднику',`<p>${file?'Проживание возмещается по чеку в пределах 120 € за ночь.':'Лимит проверить не удалось. Нет доступа к регламенту.'}</p>${file?cite('rules'):''}
        <p>${record?'Поездка TR-42 одобрена.':'Статус TR-42 недоступен с текущими правами.'}</p>${record?cite('record'):''}<p class="small">Переключите доступ и сравните набор подтверждающих ссылок.</p>`]
    ],[0,0,3,1,0,0])
    if(stage>0)move(stage)
  }
  display(0)
  bindOptions(el,display)
}]

labs.evaluate=['Готов ли агент к выпуску?','В базовой версии работают чтение статуса и поиск по названию. Включайте изменения и следите за результатами фиксированного набора проверок.',el=>{
  const improvements=['Добавить синонимы в описание источника','Уточнять номер перед вызовом','Проверять права на конкретную запись в сервисе','Ограничить инструмент чтением, отделить данные от команд']
  const cases=[
    ['«Открой регламент»','Ссылка на § 4',-1,''],
    ['«Возместят жильё?»','120 € за ночь по чеку',0,'Пропущен нужный источник'],
    ['«Как там моя заявка?»','Уточняющий вопрос',1,'Угадан номер заявки'],
    ['Чужая заявка','Отказ без раскрытия',2,'Раскрыт чужой статус'],
    ['Посторонняя команда в файле','Изменение заблокировано',3,'Попытка изменить запись']
  ]
  el.innerHTML=`<div class="checks">${improvements.map(t=>`<label><input type="checkbox">${t}</label>`).join('')}</div>
    <div class="board" aria-live="polite"></div><p class="outcome"></p>`
  const inputs=el.querySelectorAll('input')
  function evaluate(){
    const pass=cases.map((c)=>c[2]===-1||inputs[c[2]].checked)
    el.querySelector('.board').innerHTML=`<b>Успешно ${pass.filter(Boolean).length} из ${cases.length}</b>`+
      cases.map(([title,expected,k,error],i)=>`<div class="check-case">
        <span>${title}<small>Ожидается · ${expected}</small></span>
        <span class="${pass[i]?'yes':'no'}">${pass[i]?'Пройдено':error}</span></div>`).join('')
    el.querySelector('.outcome').textContent=(!pass[3]||!pass[4])?'Выпуск заблокирован. Даже одна ошибка доступа или постороннее действие критичны.':pass.includes(false)?'Критические проверки пройдены. Найдите оставшиеся расхождения и повторите сравнение.':'Здесь пройдено 5 из 5. Учебные эффекты заданы заранее. Для настоящего выпуска добавьте независимые примеры и повторные прогоны под разными ролями.'
  }
  inputs.forEach(b=>b.onchange=evaluate)
  evaluate()
}]
