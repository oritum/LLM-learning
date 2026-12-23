'use strict'

;(()=>{
  // Tiny causal decoder. Fixed vectors, a sum over the visible prefix, two ReLUs,
  // and a grammar that permits only subject → verb → punctuation → stop.
  const vocab=['','Ночью','Днём',' над',' морем',' луна',' солнце',' сияет',' встаёт','.','Конец']
  const vectors=[[0,0],[2,0],[0,2],[0,0],[0,0],[1,0],[0,1],[0,0],[0,0],[0,0],[0,0]]
  const candidates=[[5,6],[7,8],[9],[10]]
  const input=day=>[day?2:1,3,4]
  const say=ids=>ids.filter(id=>id!==10).map(id=>vocab[id]).join('')
  const pretty=n=>Number(n.toFixed(2)).toLocaleString('ru')
  const pct=p=>`${pretty(p*100)} %`
  function decode(ids,step=0,t=1){
    const sum=ids.reduce((s,id)=>s.map((v,i)=>v+vectors[id][i]),[0,0])
    const h=sum.map((x,i)=>Math.max(0,x-sum[1-i]))
    // The final two positions each admit one token. A unique choice has probability 1.
    const logits=step===0?h:step===1?[1+h[0]*.5, h[1]*.5]:[0]
    const scale=logits.map(x=>Math.exp((x-Math.max(...logits))/t))
    const z=scale.reduce((a,b)=>a+b,0)
    const options=candidates[step].map((id,i)=>({id,score:logits[i],p:scale[i]/z}))
    return {sum,h,options}
  }
  function draw(options,r){
    for(const o of options){r-=o.p;if(r<0)return o.id}
    return options.at(-1).id
  }
  function pieces(ids,numbers=false){
    return `<div class="g-pieces">${ids.map(id=>`<span>${safe(vocab[id].replace(/^ /,'␣'))}${numbers?`<small>№ ${id}</small>`:''}</span>`).join('')}</div>`
  }
  function bars(opts){
    return `<div class="g-bars">${opts.map(o=>`<div><b>${vocab[o.id]}</b><span class="meter"><i style="width:${100*o.p}%"></i></span><span>${pct(o.p)}</span></div>`).join('')}</div>`
  }
  const dayControl=d=>row(['Ночью','Днём'],Number(!!d.day),'day')
  const note='Учебная сеть с заданными весами. В каждой позиции разрешены только перечисленные варианты.'
  const nextButton=(id,t)=>button(id,t+' '+icon('arrow',16),'primary')
  function inspect({root,d,save,finish}){
    function paint(){
      const ids=input(d.day), model=decode(ids), pos=d.pos||0
      const steps=[
        ['Текст',`<div class="sentence">${say(ids)} …</div>`,'Угадай, что появится над морем. Затем загляни в генератор.'],
        ['Токены',pieces(ids,true),'Разбили текст по нашему словарю. Знак ␣ показывает пробел. Каждый номер указывает на одну запись.'],
        ['Числа',`<div class="g-pieces">${ids.map(id=>`<span>${vocab[id]}<small>(${vectors[id].join(', ')})</small></span>`).join('')}</div>`,'По номерам взяли пары чисел. В этой модели первое отвечает за ночь, второе за день. В настоящей сети координаты выучены.'],
        ['Слои',`<div class="g-vector">(${model.sum.join(', ')}) ${icon('arrow')} (${model.h.join(', ')})</div>`,'Сложили пары. Из каждого числа вычли соседнее, всё ниже нуля заменили нулём. Получили два сигнала для следующего шага.'],
        ['Шансы',bars(model.options),'Более сильный сигнал даёт больший шанс. Переключи время суток. Что изменится?']
      ]
      const [,view,desc]=steps[pos]
      const compared=d.seenDay&&d.seenNight
      redraw(root,`<p>Луми пишет рассказ о море. Проведи первую фразу от текста до выбора продолжения.</p>
        <div class="board">${dayControl(d)}
          <div class="g-flow">${steps.map(([name],i)=>`<span class="${i===pos?'current':i<pos?'done':''}">${name}</span>`).join('')}</div>
          ${pos===4&&compared?'':view}<p>${pos===4&&compared?'Сравни два расчёта из одной сети.':desc}</p>
          <div class="actions">${pos?button('prev','Назад на шаг','inline'):''}${pos<4?nextButton('go',steps[pos+1][0]):''}</div></div>
        ${pos===4&&!compared?explain('Смени время суток над схемой. Сравни обе пары вероятностей.'):''}
        ${pos===4&&compared?`<div class="comparison">${[0,1].map(n=>`<div><b>${say(input(n))}</b>${bars(decode(input(n)).options)}</div>`).join('')}</div>
        <p>Что изменило шансы слов «луна» и «солнце»?</p>${row(['Изменились веса','Изменилась первая пара чисел'],d.reply,'reply')}`:''}
        ${pos===4&&compared&&d.reply!=null?explain(d.reply===1?'Правила вычисления остались теми же. Мы применили их к другому входу. Такой запуск обученной модели называют <b>выводом</b>, или inference.':'Сравни шаг «Числа» в двух фразах. Меняется вход. Чтобы изменить сами веса, нужна отдельная настройка.',d.reply===1):''}`,id=>{
        if(id==='go')d.pos=pos+1
        else if(id==='prev')d.pos=pos-1
        else if(id.startsWith('day'))d.day=+id.at(-1)
        else{d.reply=+id.at(-1);if(d.reply===1)finish()}
        if(d.pos===4)d[d.day?'seenDay':'seenNight']=true
        save();paint()
      })
    }
    paint()
  }
  function compose({root,d,save,finish,award}){
    if(!Array.isArray(d.ids)||d.ids.length>4||!d.ids.every((v,i)=>candidates[i].includes(v)))d.ids=[]
    if(!Array.isArray(d.history))d.history=[]
    function paint(){
      const ids=[...input(d.day),...d.ids], step=d.ids.length, ended=step===4
      const r=ended?null:decode(ids,step)
      const past=d.history.filter(s=>s.startsWith(vocab[input(d.day)[0]]))
      redraw(root,`<p>Выбери слово или доверь выбор Луми. Каждый новый токен возвращается на вход. Дойди до сигнала остановки.</p>
        <div class="board">
        ${step===0?dayControl(d):''}
        <div class="sentence">${say(ids)}${step<2?' …':''}</div>
        ${pieces(ids,true)}
        ${ended?'':`<div class="small">Шаг ${step+1} · входных токенов ${ids.length} · сигналы (${r.h.join(', ')})</div>
          ${bars(r.options)}
          <div class="choices">${r.options.map(o=>button('take'+o.id,vocab[o.id]==='.'?'Точка':vocab[o.id].trim())).join('')}
          ${step<2?button('auto',icon('shuffle',16)+' Выбор Луми','primary'):''}</div>`}
        ${step?`<div class="actions">${button('undo','На шаг назад','inline')}${button('again',ended?'Другая концовка':'Сначала','secondary')}</div>`:''}</div>
        ${ended?explain('Точка сама по себе не завершает работу. В нашем генераторе остановку вызывает отдельный токен «Конец». Реальная система может также остановиться по ограничению длины.',true):`<p class="small">${step===1?'Сравни шансы глаголов после «луна» и «солнце». Можно вернуться на шаг.':step===2?'Теперь в нашем словаре разрешена только точка.':step===3?'Остался служебный сигнал. Он не появится в тексте.':'Вариант с меньшим шансом тоже может выпасть. Сравни его с реальным миром.'}</p>`}
        ${past.length?`<div class="past"><b>${past.length<2?'Собери другой текст с тем же началом':'Варианты с тем же началом'}</b>${past.map(s=>`<p>${safe(s)}</p>`).join('')}</div>`:''}`,id=>{
        if(id==='again')d.ids=[]
        else if(id==='undo')d.ids.pop()
        else if(id.startsWith('day'))d.day=+id.at(-1)
        else{
          const choice=id==='auto'?draw(r.options,Math.random()):+id.slice(4)
          d.ids.push(choice)
          if(choice===10){
            const line=say(ids)
            if(!d.history.includes(line))d.history.push(line)
            finish()
            if(d.history.filter(s=>s.startsWith(vocab[input(d.day)[0]])).length>=2)award('generation')
          }
        }
        save();paint()
      })
    }
    paint()
  }
  function sample({root,d,save,finish}){
    const settings=[.5,1,2]
    function paint(){
      const t=settings[d.t??1], r=decode(input(0),0,t)
      const draws=Array.from({length:20},(_,i)=>draw(r.options,(i+.5)/20))
      const both=d.cold&&d.hot
      redraw(root,`<p>В начале рассказа ночь. При какой настройке у слова «солнце» появится больше шансов? Сравни обе крайние настройки.</p>
        <div class="board"><strong>Ночью над морем …</strong>${row(['Ниже','Обычная','Выше'],d.t??1,'temp')}
        ${bars(r.options)}<div class="g-draws">${draws.map(v=>`<i class="ball${v}"></i>`).join('')}</div>
        <p class="small">Из 20 равномерных отметок ${draws.filter(x=>x===6).length} попали в область слова «солнце». Это деления шкалы, а не 20 случайных ответов.</p></div>
        ${both?`<p>Что сделала высокая «температура»?</p>${row(['Сблизила шансы','Проверила, что сейчас ночь'],d.answer,'a')}`:''}
        ${d.answer!=null?explain(d.answer===0?'У менее вероятного варианта вырос шанс. <b>Температура</b> меняет разброс при случайном выборе. Даже самая низкая настройка не проверяет факты.':'Время суток не менялось. Сравни длину полос у слова «солнце».',d.answer===0):''}`,id=>{
        if(id.startsWith('temp')){
          d.t=+id.at(-1);if(!d.t)d.cold=true;if(d.t===2)d.hot=true
        }else{d.answer=+id.at(-1);if(!d.answer)finish()}
        save();paint()
      })
    }
    paint()
  }
  function windowLab({root,d,save,finish}){
    const instruction=['Пиши','по-русски.'], noise=['Старый','разговор','про','чаек.'], request=['Опиши','море.']
    function paint(){
      const parts=[...instruction,...(d.trim?[]:noise),...request]
      const reserve=[1,3,5][d.size??1]
      const dropped=Math.max(0,parts.length+reserve-8)
      const ok=dropped===0&&reserve>=3
      redraw(root,`<p>Вместимость Луми — 8 токенов. Сохрани просьбу писать по-русски и оставь место хотя бы для трёх новых токенов.</p>
        <div class="board"><div class="g-window">${parts.map((x,i)=>`<span class="${i<dropped?'lost':''}">${x}</span>`).join('')}${'<span class="blank">?</span>'.repeat(reserve)}</div>
          <p>Вход ${parts.length} · резерв ${reserve} · выпало ${dropped}</p>
          ${row(['1 на ответ','3 на ответ','5 на ответ'],d.size??1,'size')}
          <div class="actions">${button('trim',d.trim?'Вернуть старую беседу':'Убрать старую беседу','secondary')}${button('send','Запустить','primary')}</div>
        </div>${d.test?explain(dropped?'Старые токены выпали слева. Луми больше не видит всю инструкцию. Убери лишнее или сократи резерв.':reserve<3?'Свободно четыре места, но на ответ ты выделил одно. Увеличь резерв до трёх.':'Вход и ответ делят <b>контекстное окно</b>. Историю может хранить приложение. Модель при этом видит только переданный фрагмент.',ok):''}`,id=>{
        d.test=id==='send'
        if(id==='trim')d.trim=!d.trim
        if(id.startsWith('size'))d.size=+id.at(-1)
        if(d.test&&ok)finish()
        save();paint()
      })
    }
    paint()
  }
  scenes.generation=[
    ['Из фразы в шансы',note,['Нажимай на название следующего шага.','На шаге «Числа» смени ночь на день и сравни первую пару.'],inspect],
    ['Куда возвращается слово?',note,['После каждого выбора посмотри на цепочку номеров.','Выбери два слова, точку и «Конец». Для открытия повтори с другим глаголом.'],compose],
    ['Регулятор неожиданности','Границы рассчитаны по двум оценкам. Значения температуры — 0,5, 1 и 2.',['Сравни цветные полосы при крайних настройках.','Сначала нажми «Ниже», затем «Выше». Стала ли разница меньше?'],sample],
    ['Хватит ли места?','Одна плитка равна учебному токену. Здесь лишнее удаляется слева. В других системах возможны отказ или сжатие.',['Вычеркнутые слова не попадут в модель.','Удали старую беседу и оставь три места на ответ. Запусти ещё раз.'],windowLab]
  ]
  function inside({root,d,save}){
    root.innerHTML=`<h1>Что выберет генератор?</h1><p>Перед выбором программа делит оценки на температуру, берёт экспоненты и делит каждую на их сумму. Так оценки превращаются в доли от 0 до 1. Этот расчёт называется softmax.</p>
      <div class="board"><label>Температура <output></output><input type="range" min="2" max="30" value="${Number(d.temp)||10}" aria-label="Температура в десятых"></label>
      <div class="g-read"></div><label>Метка выбора <output></output><input type="range" min="0" max="999" value="${Number(d.roll??900)}" aria-label="Метка в тысячных"></label>
      <div class="g-scale"><i></i></div><div class="actions">${button('roll','Вытянуть случайную метку','secondary')}</div></div>
      <p class="feedback" role="status"></p><p class="small">Здесь оценки равны 2 и 0. Для опыта берём одну из тысячи равновероятных меток от 0 до 0,999. Ручная настройка позволяет повторить выбор.</p>`
    const [temp,roll]=root.querySelectorAll('input')
    const [label,read]=root.querySelectorAll('output')
    const calc=()=>{
      d.temp=temp.valueAsNumber
      d.roll=roll.valueAsNumber
      const t=d.temp/10,r=d.roll/1000, opts=decode(input(false),0,t).options
      label.textContent=pretty(t)
      read.textContent=r.toLocaleString('ru',{minimumFractionDigits:3})
      root.querySelector('.g-read').innerHTML=`<p>После деления · ${pretty(2/t)} и 0</p>`+bars(opts)
      const scale=root.querySelector('.g-scale')
      scale.style.setProperty('--cut',100*opts[0].p+'%')
      scale.firstElementChild.style.left=100*r+'%'
      root.querySelector('.feedback').textContent=`Ночью над морем${vocab[draw(opts,r)]}… ${r<opts[0].p?'Метка попала в первый участок.':'Метка попала во второй участок.'} Так работает случайный выбор из распределения, или sampling.`
      save()
    }
    temp.oninput=roll.oninput=calc
    root.querySelector('button').onclick=()=>{roll.value=Math.floor(Math.random()*1000);calc()}
    calc()
  }
  function practice({root,d,save}){
    runExperiment(root,d,save,({start,choices,add,finish})=>{
      const box=start('Сколько стоит длинный запрос?','Агент отвечает по инструкции в 200 токенов. В ответе нужно не меньше 80 токенов. Вложись в 5 условных единиц и 3 секунды.')
      const history=choices(box,'history','Добавить к инструкции',['Весь диалог','Короткая сводка','Без истории'])
      const answer=choices(box,'answer','Размер ответа',['40 токенов','100 токенов','200 токенов'])
      const report=add(box,'strong')
      const feedback=finish('Вымышленный тариф за 100 токенов · вход 0,5, выход 2. Ожидание в этом опыте — одна миллисекунда на входной токен и 20 на выходной. У реальных систем цены и скорость различаются.')
      return ()=>{
        const n=200+[1200,200,0][history()],m=[40,100,200][answer()]
        const cost=n*.005+m*.02,time=n*.001+m*.02
        report.textContent=`Вход ${n} · выход ${m} · цена ${pretty(cost)} · ${pretty(time)} с`
        feedback.textContent=m<80?'Слишком короткий ответ. Увеличь лимит.':cost>5||time>3?'Превышен бюджет или время. Сократи историю либо ответ.':history()===2?'По числам подходит. Проверь, не потерялось ли важное уточнение пользователя.':'Сводка и ответ укладываются в ограничения. Сверь сводку с исходными требованиями.'
      }
    })
  }
  labsByWorld.generation={inside,practice}
})()
