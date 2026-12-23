;(()=>{
  'use strict'

  const option=(v,length,def=0)=>Number.isInteger(v)&&v>=0&&v<length?v:def
  const dec=(n,places=2)=>Number(n.toFixed(places)).toLocaleString('ru-RU',{maximumFractionDigits:places})
  const pct=n=>dec(n*100,1)+'%'
  const mainAction=(id,text)=>button(id,text,'primary')
  const again=(id,text)=>button(id,text,'secondary')
  const note=text=>`<p class="small">${text}</p>`
  const more=(title,text)=>`<details class="nn-more"><summary>${title}</summary>${text}</details>`
  const board=body=>`<div class="board nn-board">${body}</div>`
  const actions=body=>`<div class="actions">${body}</div>`
  const last=id=>Number(id.at(-1))

  // Only explicit actions update the trial or grant progress. Opening a saved scene just draws it.
  function trial({root,d,save},view,act){
    function paint(){
      redraw(root,view(),id=>{
        act(id)
        save()
        paint()
      })
    }
    paint()
  }

  scenes.attention=[
    ['Кто свернул к берегу?', 'Ты связываешь слова по смыслу и форме. Здесь ещё нет расчёта внимания.',
      ['Произнеси вместо «она» название каждого судна.', 'Лодка — она, катер — он. Если вместо катера взять яхту, к кому подходит «она»?'],reference],
    ['Важны ли места слов?', 'Конец маршрута читает сразу три позиции. Мы можем убрать подсказку о порядке из одного слоя.',
      ['У маршрута с теми же остановками может быть другой конец.', 'Поменяй остановки местами. Подключи номера мест, чтобы различить два порядка.'],order],
    ['Сколько взять от каждого слова?', 'Доли и итог вычисляются в браузере. Каждая остановка обозначена одним числом, которое мы выбрали сами.',
      ['Линия толще, если слово передаёт большую долю сигнала.', 'Выбери «Ближе к финишу» и усили запрос. Сравни долю парка с долями остальных.'],focus],
    ['Как удержать сразу две связи?', 'Две головы внимания считают свои доли независимо. Их настройки заданы для этой задачи.',
      ['Два места маршрута нужно различать даже после перестановки.', 'Включи оба канала и проверь маршрут. Для открытия оставь по очереди каждый канал в одиночку.'],heads],
    ['Что доходит до финиша?', 'Считаем короткий блок с двумя головами и двумя нейронами. Для наглядности пропустили нормировку.',
      ['Какая операция передаёт сведения между местами?', 'Пройди схему с выключенным обменом и включи его. После расчёта выбери, что изменило числа финиша.'],block]
  ]
  scenes.training=[
    ['За что исправлять вес?', 'Браузер обучает один нейрон с двумя возможными ответами. Начальное число выбрано для наглядности.',
      ['Под дождём нужен зонт. Куда должен сдвинуться его шанс?', 'Увеличь вес. Продолжай обучение, пока шанс зонта не превысит 80%.'],correct],
    ['Получится ли в другой день?', 'Один вес для погоды и шесть для имён. Программа действительно меняет их по ошибкам.',
      ['Отложи два случая, где у Ани и Бори погода сменилась.', 'Отметь «Аня · солнце» и «Боря · дождь». Обучи на остальных, затем открой проверку.'],holdout],
    ['Всегда ли полезно учиться дольше?', 'Две намеренные ошибки в примерах. Показана средняя ошибка на двух разных наборах.',
      ['Проверь, что Ева и Илья взяли по правилам игры. Сравни результат до и после исправления.', 'Проверь 20 шагов с двумя ошибками. Исправь оба последних примера и повтори 20 шагов.'],overfit],
    ['Чему учит хороший ответ?', 'Ситуации и ответы написаны для опыта. Ты выбираешь учебный материал, большую модель здесь не запускаем.',
      ['Продолжить текст, выполнить просьбу и выбрать лучший ответ — разные задачи.', 'Сначала возьми рассказы, затем пары с готовым ответом. Для последнего задания сравни два ответа.'],stages],
    ['Что перенести на другой компьютер?', 'Копируем числа внутри браузера. Оба компьютера используют одну программу и одинаково читают слова.',
      ['Обучение меняет веса. Чтобы не учить копию сначала, передай именно их.', 'Обучи, сохрани, скопируй и загрузи веса. Сравни оба компьютера в дождь и на солнце.'],copy]
  ]
  labsByWorld.attention={inside:inspectAttention,practice:handoff}
  labsByWorld.training={inside:inspectTraining,practice:diagnose}

  function reference(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>{
      const n=option(d.n,3)
      const other=n===2?'яхту':'катер'
      const pronoun=n===1?'Он':'Она'
      const ok=d.pick===n
      const choices=['Лодка',other,'Подходят оба судна']
      const why=['«Лодка» и «она» одного рода. Теперь изменим одно слово.','Теперь «он» указывает на катер, хотя лодка всё ещё впереди.','Оба названия подходят. Вероятная догадка ещё оставляет место сомнениям. Полезно попросить уточнение.']
      return `<p>Два судна отправились на остров. Выбери, к какому из них относится слово «${pronoun.toLowerCase()}». Если ясного ответа нет, отметь это.</p>`+
        board(`${note(`Радиограмма ${n+1} из 3`)}<strong>Лодка обогнала ${other}. <mark>${pronoun}</mark> свернула к берегу.</strong>
          ${row(choices,d.pick,'ship')}
          ${d.pick!=null?`<div class="nn-wire" role="status"><b>${pronoun}</b><span aria-hidden="true">⟶</span><b>${choices[option(d.pick,3)]}</b></div>`:''}`)+
        (d.pick!=null?explain(ok?why[n]:n===2?'И лодка, и яхта могут свернуть. Как понять, кого имели в виду?':'Проверь род слова. Как звучит «лодка свернул» или «катер свернула»?',ok):'')+
        (ok&&n<2?mainAction('next',n?'Заменить катер яхтой':'Заменить «она» на «он»'):'')
    },id=>{
      if(id==='next'){d.n=option(d.n,3)+1;delete d.pick}
      else{
        d.pick=last(id)
        if(d.pick===2&&d.n===2)finish()
      }
    })
  }

  // Each stop has a message v and a position k. A scalar query and key have scale sqrt(1).
  const park='Парк', museum='Музей'
  function routeData(reverse=false){
    return (reverse?[park,museum,'Финиш']:[museum,park,'Финиш']).map((name,i)=>({
      name,k:[-1,1,0][i],v:name===park?1:name===museum?-1:0
    }))
  }
  function attend(route,q,position=2,mask=true,ordered=true){
    const scores=route.map(({k},i)=>mask&&i>position?-Infinity:q*(ordered?k:0))
    const max=Math.max(...scores)
    const fractions=scores.map(s=>Math.exp(s-max))
    const sum=fractions.reduce((a,b)=>a+b,0)
    const shares=fractions.map(f=>f/sum)
    const parts=shares.map((a,i)=>a*route[i].v)
    return {scores,shares,parts,value:parts.reduce((a,b)=>a+b,0)}
  }
  const decode=v=>v>0?park:v<0?museum:'Нет перевеса'
  function routeLine(route,index=2){
    return `<div class="nn-track">${route.map(({name},i)=>`<span${i===index?' class="nn-now"':''}><small>Место ${i+1}</small><b>${name}</b></span>`).join('')}</div>`
  }
  function order(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>{
      const path=routeData(!d.swap)
      const result=attend(path,2,2,true,!!d.order)
      const solved=d.swap&&d.order
      return '<p>Луми должен попасть в парк прямо перед финишем. Поменяй местами остановки. Сможет ли Луми заметить перестановку по списку слов?</p>'+
        board(`${routeLine(path)}
          ${actions(again('swap','Поменять местами')+button('order','Учитывать места','choice',!!d.order))}
          <div class="nn-read">${note('Что видит Луми')}${d.order?path.map(({name},i)=>`${i+1}. ${name}`).join(' · '):'Музей, Парк, Финиш по одному разу'}</div>
          <span>Перед финишем · <b>${decode(result.value)}</b></span>`)+
        explain(solved?'Слова остались прежними. Добавив сведения о месте каждого слова, Луми смог отличить второй пункт от первого. Настоящие модели тоже учитывают порядок токенов. Как же информация дойдёт от парка до финиша?':
          d.order?'Теперь Луми различает остановки по порядку. А у тебя парк стоит прямо перед финишем?':
          d.swap?'Порядок изменился. Но в списке по-прежнему те же три слова. Дай Луми подсказку о местах.':'Пока вклад двух остановок одинаков. Попробуй переставить их.',solved)
    },id=>{
      d[id]=!d[id]
      if(d.order&&d.swap)finish()
    })
  }

  function flow(route,r){
    // The visible width encodes the actual normalized weight. The text gives a nonvisual equivalent.
    const curves=r.shares.map((s,i)=>s?`<path d="M${50+i*100} 2 C${50+i*100} 43 150 24 150 60"
      stroke-width="${s*24}" stroke="${['var(--accent)','var(--good)','var(--soft)'][i]}"/>`:'').join('')
    return `<div class="nn-flow">
      <div class="nn-sources">${route.map(({name,v},i)=>`<span><b>${name}</b><small>Сигнал ${signed(v)}</small><strong>${pct(r.shares[i])}</strong></span>`).join('')}</div>
      <svg viewBox="0 0 300 62" aria-hidden="true" fill="none">${curves}</svg>
      <div class="nn-result">На финише <b>${dec(r.value)} · ${decode(r.value)}</b></div>
    </div>`
  }
  function focus(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>{
      const q=(option(d.dir,3,1)-1)*(d.strong?2:1)
      const path=routeData(),r=attend(path,q)
      const ok=r.shares[1]>.8
      return '<p>Финишу нужны сведения о последней остановке. Направь запрос так, чтобы парк передал больше 80% общей доли.</p>'+
        board(`${row(['Ближе к старту','Поровну','Ближе к финишу'],option(d.dir,3,1),'dir')}
          ${flow(path,r)}${actions(button('strong',d.strong?'Ослабить запрос':'Усилить запрос','secondary'))}
          ${note('Сигнал парка положительный, музея отрицательный. Толщина линии показывает долю каждого.')}`)+
        explain(ok?'Сигналы смешались с разными долями. Победил парк. Такой способ собрать сведения с других мест называют <b>вниманием</b> (Attention). Доли зависят от запроса и текста. Они показывают вклад в смесь, а не шанс правильного ответа.':
          q===0?'При равных долях +1 и −1 гасят друг друга. Выбери направление.':
          q<0?'Перевес у музея. Смести внимание к другой остановке.':'У парка самая большая доля. Можно ли сделать разрыв ещё заметнее?',ok)+
        more('Как получается число на финише?',`<p>Каждый сигнал умножаем на его долю. Складываем три вклада с учётом знаков. Здесь это ${r.parts.map(n=>dec(n,3)).join(', ')}. В большой модели складываются целые векторы. Доли на экране округлены.</p>`)
    },id=>{
      if(id==='strong')d.strong=!d.strong
      else d.dir=last(id)
      if(d.strong&&d.dir===2)finish()
    })
  }

  function heads(ctx){
    const {d,finish,award}=ctx
    const active=()=>[!!d.first,!!d.second]
    trial(ctx,()=>{
      const path=routeData(d.swap)
      const on=active()
      return `<p>Передай Луми сразу две подсказки. Где начали путь и куда зашли перед финишем? Подключи нужные каналы.</p>`+
        board(`${routeLine(path)}<div class="nn-heads">${on.map((yes,i)=>{
          const r=attend(path,i?2:-2)
          return `<div>${button(i?'second':'first',(i?'Последняя':'Первая')+' остановка','choice',yes)}
            ${yes?`<span class="nn-mini">${r.shares.map(s=>`<i style="width:${s*100}%"></i>`).join('')}</span>
              ${note('Доли по порядку · '+r.shares.map(pct).join(' / '))}<b>${dec(r.value)} · ${decode(r.value)}</b>`:'<span>Канал отключён</span>'}</div>`
        }).join('')}</div>${actions(again('swap','Развернуть путь')+mainAction('check','Проверить обе связи'))}`)+
        (d.test?explain(on.every(Boolean)?`От музея до парка или наоборот — у каждого канала свой запрос. Их называют <b>головами внимания</b>. Слой соединяет результаты и передаёт дальше. В настоящей сети их роли возникают при обучении и часто пересекаются.`:'У выключенного канала нет результата. Из чего теперь узнать обе остановки?',on.every(Boolean)):'')+
        note(`Дополнительный опыт · оставь по очереди каждый канал в одиночку, затем проверь оба вместе. Проверено отдельно ${Number(!!d.sawFirst)+Number(!!d.sawSecond)} из 2.`)
    },id=>{
      d.test=id==='check'
      if(!d.test)d[id]=!d[id]
      if(d.first&&!d.second)d.sawFirst=true
      if(!d.first&&d.second)d.sawSecond=true
      if(d.test&&active().every(Boolean)){
        finish()
        if(d.sawFirst&&d.sawSecond)award('attention')
      }
    })
  }

  // Reduced block: two scalar heads, residual additions, a position-wise ReLU network.
  // The input is [position, stop, first, last, direction1, direction2]; the last four start at zero.
  function transform(path,connected){
    return path.map(({k,v},i)=>{
      const a=connected?attend(path,-2,i).value:0
      const b=connected?attend(path,2,i).value:0
      const first=Math.max(0,b-a),second=Math.max(0,a-b)
      return [[k,v,0,0,0,0],[k,v,a,b,0,0],[k,v,a,b,first,second]]
    })
  }
  function block(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>{
      const phase=option(d.phase,3)
      const path=routeData(d.swap)
      const values=transform(path,d.connected)
      const out=values[2][phase]
      const outcome=out[4]>out[5]?'Музей → Парк':out[5]>out[4]?'Парк → Музей':'Маршрут не различим'
      const observe=d.connected&&phase===2
      const caption=['Пока у финиша есть только собственные числа. Запусти обмен между местами.',
        d.connected?'Внимание принесло на финиш две подсказки. Теперь сеть на каждом месте сравнит их.':'Обмен отключён. Подсказки нулевые. Посмотрим, поможет ли одна местная сеть.',
        d.connected?'Два нейрона сравнили, какая из подсказок больше. Каждый пропустил только положительную разницу.':'Сеть получила два нуля. Включи обмен и повтори опыт.'][phase]
      return '<p>Маршрут должен целиком дойти до финиша. Что произойдёт, если каждый узел будет работать в одиночку?</p>'+
        board(`${routeLine(path)}
          <div class="nn-chain">${['Своё место','Обмен','Сеть на месте'].map((t,i)=>`<span class="${i===phase?'nn-now':''}">${t}<b>${out.slice(i*2,i*2+2).map(n=>dec(n)).join(' · ')}</b></span>`).join('')}</div>
          ${note('Числа на финише после каждого шага')}
          ${phase===2?`<b>${outcome}</b>`:''}
          <p>${caption}</p>
          ${actions((d.disconnected?button('exchange',d.connected?'Отключить обмен':'Включить обмен','secondary'):'')+
            (phase<2?mainAction('step',phase?'Пропустить через сеть':'Проверить обмен'):d.connected?again('swap','Развернуть и повторить'):''))}`)+
        (observe?'<p>Как сведения о двух остановках попали на финиш?</p>'+row(['Благодаря обмену','Местная сеть увидела весь путь'],d.answer,'why')+
          (d.answer!=null?explain(d.answer===0?'В <b>трансформере</b> (Transformer) внимание переносит сведения между позициями. Затем одна и та же сеть обрабатывает каждую позицию отдельно. Новый блок получает уже уточнённые числа. Повторяя это, модель может связать слова через несколько промежуточных подсказок.':'Вспомни результат с выключенным обменом. Местная сеть и тогда работала.',d.answer===0):''):'')+
        more('Что ещё делает настоящий блок?',`<p>Новые числа прибавляют к прежним. Так исходная информация может пройти дальше по <b>остаточной связи</b>. Нормировка приводит числа к сопоставимому масштабу. На схеме мы сохранили старые числа и отвели для новых пустые места. Показан только финиш.</p>`)
    },id=>{
      if(id==='step'){
        d.phase=option(d.phase,3)+1
        if(d.phase===2&&!d.connected)d.disconnected=true
      }else if(id==='exchange'||id==='swap'){
        if(id==='exchange')d.connected=!d.connected
        else d.swap=!d.swap
        d.phase=0
        delete d.answer
      }else{
        d.answer=last(id)
        if(d.answer===0&&d.connected&&d.disconnected&&d.phase===2)finish()
      }
    })
  }

  function inspectAttention({root,d,save}){
    runExperiment(root,d,save,({start,add,choices,slider,finish})=>{
      const panel=start('Из чего получилась доля?', 'Выбери место, откуда идёт запрос. Сравни две головы и попробуй открыть будущее. Как изменится смесь?')
      const order=choices(panel,'order','Порядок остановок',['Музей → Парк','Парк → Музей'])
      const point=choices(panel,'point','Место запроса',['Из первого места','Из второго','С финиша'],1)
      const mask=choices(panel,'mask','Видимость позиций',['До текущего включительно','Открыть будущее'])
      const strength=slider(panel,'strength','Сила запросов',0,4,2)
      const numbers=add(panel,'div','','nn-calculation')
      const result=finish('У нас один ключ и одно значение на место. В модели запрос, ключ и значение — векторы, полученные из текущих чисел токена с помощью обученных весов. При длине ключа больше единицы оценку делят на квадратный корень из этой длины.')
      result.after(Object.assign(document.createElement('details'),{
        className:'nn-more',innerHTML:'<summary>Как повторить расчёт?</summary><p>Оценка здесь равна запросу, умноженному на ключ. Функция softmax превращает оценки в доли. Возводим число e (около 2,72) в степень каждой доступной оценки и делим результат на сумму всех таких чисел. Недоступным местам даём ноль. Умножаем доли на значения и складываем. Для расчёта берутся точные числа, на экране они округлены.</p>'
      }))
      return ()=>{
        const path=routeData(order()===1)
        const i=point(), causal=mask()===0, q=strength()
        const results=[attend(path,-q,i,causal),attend(path,q,i,causal)]
        numbers.innerHTML=routeLine(path,i)+`<div class="nn-heads">${results.map(({scores,shares,parts,value},h)=>`
          <div><b>Голова ${h+1} · запрос ${signed(h?q:-q)}</b>
          <table><caption class="sr">Расчёт головы ${h+1}</caption><thead><tr><th>Слово</th><th>Оценка</th><th>Доля</th><th>Вклад</th></tr></thead>
          <tbody>${path.map(({name},j)=>`<tr><th>${name}</th><td>${Number.isFinite(scores[j])?scores[j]:'скрыто'}</td><td>${pct(shares[j])}</td><td>${dec(parts[j])}</td></tr>`).join('')}</tbody></table>
          <b>Смесь ${dec(value)}</b></div>`).join('')}</div>
          ${note(path.map(({name,k,v})=>`${name} · ключ ${signed(k)}, значение ${signed(v)}`).join(' / '))}`
        result.textContent=(i===2?'На финише все три места уже видны. Перейди к первому или второму.':
          causal?'Маска исключает будущие токены до расчёта долей. Так при обучении продолжению сеть не подсматривает ответ.':'Мы открыли будущее. Теперь ответ может попасть во входные данные. Для честного прогноза продолжения это недопустимо.')+
          (q===0?' Оба запроса нулевые, доступные места равноправны.':'')
      }
    })
  }

  function handoff(ctx){
    const {d}=ctx
    const files=['План','Смета'],people=['Ира','Саша']
    trial(ctx,()=>{
      const ready=d.file===1&&d.person===0&&d.chat&&d.access
      return `<h1>Какой файл и кому?</h1>
        <p>Ира и Саша обсуждают план и смету. В чате пишут «Передай ей это». Настрой черновик для Луми. Одного правдоподобного совпадения мало.</p>
        ${board(`${actions(again('chat','Уточнить просьбу')+again('access','Сверить доступ'))}
          ${d.chat?'<p><b>Автор просьбы</b> · «Смету для Иры, пожалуйста».</p>':''}
          ${d.access?note('В учебном списке Ире доступны оба файла, Саше только план.'):''}
          <div class="nn-heads"><div><b>Файл</b>${row(files,d.file,'file')}</div><div><b>Получатель</b>${row(people,d.person,'person')}</div></div>
          ${actions(mainAction('check','Проверить черновик'))}`)}
        ${d.checked?explain(!d.chat?'«Ей» и «это» не определяют пару однозначно. Запроси уточнение.':
          !d.access?'Нужно отдельно проверить права получателя.':
          d.file!==1||d.person!==0?'Сверь оба поля с уточнённой просьбой. Один верный получатель не исправит ошибку в файле.':
          'Файл и получатель подтверждены. Система может показать черновик для согласования. Доли внимания сами по себе не подтверждают намерение человека или право доступа.',ready):''}
        ${note('Учебная ситуация. Файлы никуда не отправляются.')}`
    },id=>{
      d.checked=id==='check'
      if(id==='chat'||id==='access')d[id]=true
      if(id.startsWith('file'))d.file=last(id)
      if(id.startsWith('person'))d.person=last(id)
    })
  }

  // Binary logistic regression. x[0] is the weather (+1 or -1); one name coordinate is active.
  // Update the whole batch from the same frozen predictions, then apply one gradient step.
  const names=['Аня','Боря','Вера','Глеб','Ева','Илья']
  const gear=rain=>rain?'зонт':'кепку'
  function sample(person,weather,wrong=false){
    const target=Number(wrong?weather<0:weather>0)
    return {person,weather,target,title:`${names[person]} · ${weather>0?'дождь':'солнце'}`}
  }
  function examples(faults=0){
    return names.map((name,i)=>sample(i,i%2?-1:1,!!(faults & (1<<i))))
  }
  const reserved=[sample(0,-1),sample(1,1)]
  const sigmoid=x=>1/(1+Math.exp(-x))
  const predict=(w,s)=>sigmoid(w[0]*s.weather+w[s.person+1])
  const loss=(p,target)=>-Math.log(target?p:1-p)
  const average=a=>a.reduce((x,y)=>x+y,0)/a.length
  function evaluate(w,batch){
    const probs=batch.map(s=>predict(w,s))
    const errors=batch.map((s,i)=>loss(probs[i],s.target))
    const wins=batch.map((s,i)=>s.target?probs[i]>.5:probs[i]<.5)
    return {probs,error:average(errors),wins,total:wins.filter(Boolean).length}
  }
  function learn(batch,count){
    const w=Array(7).fill(0)
    for(let t=0;t<count;t++){
      const error=batch.map(s=>s.target-predict(w,s))
      batch.forEach(({person,weather},i)=>{
        const change=2*error[i]/batch.length
        w[0]+=weather*change
        w[person+1]+=change
      })
    }
    return w
  }

  function forecasts(p){
    return `<div class="nn-probs"><strong>Зонт · ${pct(p)}</strong><strong>Кепка · ${pct(1-p)}</strong>
      <span class="nn-mini"><i style="width:${p*100}%"></i><i style="width:${100-p*100}%"></i></span></div>`
  }
  function correct(ctx){
    const {d,finish}=ctx
    const initial=-.5
    trial(ctx,()=>{
      const w=Number.isFinite(d.w)&&Math.abs(d.w)<10?d.w:initial
      const p=sigmoid(w), err=loss(p,1)
      const first=d.adjust==null
      const auto=d.adjust===1
      const ok=p>.8
      return `<p>В нашей игре в дождь берут зонт, на солнце кепку. У Луми первая фраза «Идёт дождь. Аня берёт…». В образце стоит <b>зонт</b>. Как исправить прогноз?</p>`+
        board(`${forecasts(p)}
          <div class="nn-metrics"><span>Вес дождя <b>${dec(w)}</b></span><span>Ошибка <b>${dec(err,3)}</b></span><span>Шаги <b>${option(d.steps,101)}</b></span></div>
          ${note('Сигнал дождя равен +1. Чем больше вес, тем выше шанс зонта. Чем ниже шанс нужного слова, тем больше ошибка.')}
          ${first||!auto?row(['Уменьшить вес','Увеличить вес'],d.adjust,'adjust'):
            actions(mainAction('step','Ещё один шаг')+again('reset','К началу'))}
          ${!first?note(`До обучения · шанс зонта ${pct(sigmoid(initial))}, ошибка ${dec(loss(sigmoid(initial),1),3)}.`):''}`)+
        (first?note('Сначала у сети ещё нет опыта. В больших сетях многие веса вначале случайны, поэтому текст часто получается бессвязным.'):
          explain(!auto?'Шанс зонта стал ещё ниже, а ошибка выросла. Попробуй изменить вес в другую сторону с той же начальной точки.':
            ok?'Шанс нужного слова вырос. При каждом шаге программа сравнивала его с образцом и меняла вес. Чем точнее прогноз, тем меньше поправка. Получится ли с другими фразами?':
            'Программа прибавила к весу недостающую до единицы долю. Повтори шаги, пока шанс зонта не превысит 80%.',ok))+
        more('Почему поправка именно такая?',`<p>Для зонта цель равна 1. Если шанс зонта равен 0,38, до цели не хватает 0,62. При сигнале +1 и шаге обучения 1 как раз столько стоит прибавить к весу, чтобы уменьшить нашу ошибку. Для кепки цель была бы 0. Сеть побольше вычисляет поправки от выхода назад к каждому весу.</p>`)
    },id=>{
      if(id==='reset'){delete d.steps;delete d.adjust;delete d.w;return}
      if(id==='step'){
        if(d.steps>=100)return
        d.w+=1-sigmoid(d.w)
        d.steps++
      }else{
        d.adjust=last(id)
        d.w=initial+(d.adjust?1:-1)*(1-sigmoid(initial))
        d.steps=1
      }
      if(sigmoid(d.w)>.8)finish()
    })
  }

  const examplesView=(batch,evaluation)=>`<div class="nn-predictions">${batch.map((s,i)=>{
    const p=evaluation.probs[i]
    return `<span><b>${s.title}</b> ${gear(p>.5)} · ${pct(Math.max(p,1-p))} ${evaluation.wins[i]?'✓':'×'}</span>`
  }).join('')}</div>`
  function holdout(ctx){
    const {d,finish}=ctx
    const all=examples().concat(reserved)
    if(!Array.isArray(d.held))d.held=[]
    d.held=[...new Set(d.held.filter(n=>option(n,8,-1)>=0))].slice(0,2)
    const selected=i=>d.held.includes(i)
    const intended=()=>selected(6)&&selected(7)
    trial(ctx,()=>{
      const train=all.filter((s,i)=>!selected(i))
      const test=all.filter((s,i)=>selected(i))
      const w=learn(train,6)
      const result=d.test&&test.length===2?evaluate(w,test):null
      const pass=intended()&&result?.total===2
      return `<p>Отложи две фразы на проверку. В первый день Аня попала под дождь, Боря гулял на солнце. Выбери для них <b>другую погоду</b>. Обучим Луми на остальных фразах.</p>`+
        board(`<div class="nn-grid">${all.map((s,i)=>button('hold'+i,`${s.title}<small>${selected(i)?'На проверку':'берёт '+gear(s.target)}</small>`,'choice',selected(i))).join('')}</div>
          ${actions(note(`Отложено ${test.length} из 2`)+(d.learned?mainAction('test','Открыть проверку'):mainAction('train','Обучить на остальных')))}
          ${d.learned?`<b>За 6 шагов вес погоды вырос с 0 до ${dec(w[0])}</b>${note('У каждого имени появился и свой вес. Сработает ли общая подсказка о погоде в новый день?')}`:''}
          ${result?examplesView(test,result):''}`)+
        (d.missing?explain('Оставь для проверки ровно две карточки. Повторное нажатие возвращает карточку в обучение.'):
          result?explain(pass?'В проверке обе фразы новые. Общий вес погоды сработал и с другими сочетаниями. Это <b>обобщение</b>. Две удачи ещё не гарантируют успех в любой ситуации.':
            `Удачных прогнозов ${result.total} из 2. Для нашего опыта отложи Ане солнечный день, а Боре дождь.`,pass):
            note('Дождь даёт сигнал +1, солнце −1. Вес имени добавляется только к фразам с этим именем. Во время проверки веса остаются прежними.'))
    },id=>{
      d.missing=false
      if(id==='train'){
        d.missing=d.held.length!==2
        d.learned=!d.missing
      }else if(id==='test'){
        d.test=true
        if(intended()&&evaluate(learn(examples(),6),reserved).total===2)finish()
      }else{
        d.test=d.learned=false
        const i=last(id)
        if(selected(i))d.held=d.held.filter(n=>n!==i)
        else d.held=d.held.slice(-1).concat(i)
      }
    })
  }

  const bothErrors=(1<<4)|(1<<5)
  function benchmark(faults,steps){
    const batch=examples(faults)
    const w=learn(batch,steps)
    return {train:evaluate(w,batch),test:evaluate(w,reserved),w}
  }
  function comparison(rows){
    return `<div class="nn-comparison"><table><thead><tr><th>Запуск</th><th>Знакомые</th><th>Новые</th></tr></thead>
      <tbody>${rows.map(([label,{train,test}])=>`<tr><th>${label}</th>${[train,test].map((r,i)=>`<td>
        <b>${r.total} из ${r.probs.length}</b><small>Ошибка ${dec(r.error,3)}</small>
        <span class="nn-error ${i?'nn-test':''}"><i style="width:${Math.min(100,r.error*80)}%"></i></span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  }
  function overfit(ctx){
    const {d,finish,award}=ctx
    d.faults=[0,16,32,48].includes(d.faults)?d.faults:bothErrors
    trial(ctx,()=>{
      const batch=examples(d.faults)
      const rows=[]
      if(d.early)rows.push(['2 шага · 2 ошибки',benchmark(bothErrors,2)])
      if(d.late)rows.push(['20 шагов · 2 ошибки',benchmark(bothErrors,20)])
      if(d.partial)rows.push(['20 шагов · 1 ошибка',benchmark(d.partial,20)])
      if(d.clean)rows.push(['20 шагов · без ошибок',benchmark(0,20)])
      const solved=d.clean&&d.late
      return `<p>В двух фразах перепутаны вещи. Сначала обучи Луми с этими ошибками. Затем исправь вещи у Евы и Ильи, повтори обучение и сравни прогнозы.</p>`+
        board(`${note('Четыре верных примера и ещё два ниже. Правило игры — в дождь зонт, на солнце кепка.')}
          <div class="nn-grid nn-pair">${batch.slice(4).map((s,i)=>button('flip'+(i+4),`${s.title}<b>${gear(s.target)} ↻</b>`)).join('')}</div>
          ${actions(mainAction('run','Обучить 20 шагов')+again('dirty','Вернуть две ошибки'))}
          ${rows.length?comparison(rows)+note('Число удачных прогнозов и средняя ошибка. Чем короче полоска ошибки, тем лучше. Каждый запуск начинается с тех же нулевых весов.') :''}`)+
        (rows.length&&!solved?explain(!d.late?'Для сравнения верни обе ошибки и обучи заново.':'На знакомых фразах всё верно по показанным образцам. А как на новых? Нажимай на вещи, чтобы исправить образцы, затем повтори обучение.'):
          solved?explain('После исправления примеров сеть лучше угадывает в другую погоду. Урок для больших моделей тот же. Если в текстах много ошибок, сеть может выучить и их.',true):'')+
        (d.late?`<div class="nn-extra"><b>Дополнительный опыт · когда остановиться?</b>
          ${d.early?`<p>Сравни 2 и 20 шагов с теми же двумя ошибками. Как изменились результаты?</p>
            ${row(['Лучше везде','Лучше только на знакомых'],d.reason,'reason')}
            ${d.reason!=null?explain(d.reason===1?'На знакомых примерах ошибка упала, на новых выросла. Это <b>переобучение</b>. Сеть слишком сильно связала вещь с именем. Проверка на отдельных фразах помогает заметить это вовремя.':'Посмотри на последний столбец у двух запусков с ошибками. Где полоска короче?',d.reason===1):''}`:
            actions(again('early','Сравнить с 2 шагами на испорченных данных'))}</div>`:'')
    },id=>{
      if(id==='run'){
        if(d.faults===bothErrors)d.late=true
        else if(!d.faults)d.clean=true
        else d.partial=d.faults
        if(d.clean&&d.late)finish()
      }else if(id==='dirty')d.faults=bothErrors
      else if(id.startsWith('flip'))d.faults^=1<<last(id)
      else if(id==='early')d.early=true
      else{
        d.reason=last(id)
        if(d.early&&d.late&&d.reason===1)award('training')
      }
    })
  }

  function stages(ctx){
    const {d,finish}=ctx
    const tasks=[
      ['Как устроены фразы?','Луми ещё не умеет продолжать обычный текст. Где взять много примеров следующего слова?',
        'В самом тексте уже есть ответ для каждого шага. «Идёт» → «дождь». Предсказание следующих токенов на больших наборах текстов помогает освоить язык и связи между понятиями. Это <b>предварительное обучение</b> (pre-training).',1],
      ['Как выполнить просьбу?','Луми умеет дописывать рассказы. Теперь ему нужны примеры того, как отвечать на просьбу одной фразой.',
        'На готовых парах «просьба и хороший ответ» можно дополнительно учить уже подготовленную сеть. Это один из видов <b>дообучения</b> (fine-tuning).',2],
      ['Какой ответ полезнее?','Два ответа верны. Человек предпочитает короткий. Какие данные помогут Луми учитывать это предпочтение?',
        'Люди отмечают, какой вариант лучше. Программа может использовать эти оценки для изменения весов. Это <b>обучение по обратной связи</b>. Одна оценка в чате сама по себе не запускает обучение.',0]
    ]
    const materials=[
      '<b>Сравнения</b><small>Из двух ответов выбрали короткий</small>',
      '<b>Рассказы</b><small>«Идёт дождь. Аня берёт зонт…»</small>',
      '<b>Просьбы с образцами</b><small>«Что взять в дождь?» → «Возьми зонт»</small>'
    ]
    trial(ctx,()=>{
      const n=option(d.stage,3)
      const [title,prompt,why,goal]=tasks[n]
      const ok=d.pick===goal
      const wrong=['Здесь уже нужны два готовых ответа и оценка человека.','Из рассказа можно выучить продолжение сюжета. А где показано, как выполнить конкретную просьбу?','Образец даёт один ответ. Сейчас нужен другой вид примеров.']
      return `<p>Собери программу обучения для Луми. Подбери материал к каждой задаче.</p>`+
        board(`${note(`Задача ${n+1} из 3`)}<strong>${title}</strong><p>${prompt}</p>
          <div class="nn-materials">${row(materials,d.pick,'pack')}</div>`)+
        (d.pick!=null?explain(ok?why:wrong[option(d.pick,3)],ok):'')+
        (ok&&n<2?mainAction('next','Следующая задача'):ok?'<p>После предварительного обучения модель настраивают, например, на просьбах и оценках ответов. Такие этапы вместе называют <b>последующим обучением</b> (post-training). У разных моделей порядок и набор заданий различаются.</p>':'')+
        more('Откуда берутся примеры?', '<p>В ход идут открытые тексты, материалы по лицензии, специально написанные задания и ответы, иногда примеры, созданные другими моделями. Подготовка включает отбор, удаление повторов и проверку качества. Набор зависит от задачи и разрешений на использование данных.</p>')
    },id=>{
      if(id==='next'){d.stage=option(d.stage,3)+1;delete d.pick}
      else{
        d.pick=last(id)
        if(d.stage===2&&d.pick===0)finish()
      }
    })
  }

  const vectorString=w=>`[${w.map(n=>dec(n,3)).join(' · ')}]`
  const validWeights=w=>Array.isArray(w)&&w.length===7&&w.every(n=>Number.isFinite(n)&&Math.abs(n)<20)
  function copy(ctx){
    const {d,finish}=ctx
    const steps=[['fit','Обучить А'],['write','Сохранить веса'],['send','Скопировать на Б'],['load','Загрузить в память Б']]
    const left=()=>learn(examples(),d.stage>0?6:0)
    const right=()=>validWeights(d.right)?d.right:null
    const input=()=>sample(0,d.weather===1?-1:1)
    const same=()=>right()&&predict(left(),input())===predict(right(),input())
    trial(ctx,()=>{
      const n=option(d.stage,5)
      const done=d.sun&&d.rain
      const memory=(tag,w,desc)=>`<div><b>Компьютер ${tag}</b>${note(desc)}
        ${w?`<strong>${pct(predict(w,input()))} за зонт</strong>`:'<span>Пока без прогноза</span>'}</div>`
      const tips=['У А пока семь нулевых весов. Сначала обучи его на шести верных примерах.',
        'Теперь веса изменились. Как перенести результат, если на втором компьютере нет обучающих фраз?',
        'Снимок чисел записан на диск. Скопируй файл на второй компьютер.',
        'Файл уже на диске Б. Чтобы считать по нему, загрузи веса в рабочую память.',
        'На обоих компьютерах одинаковые веса. Сравни ответы на два разных сообщения.']
      return '<p>Можно ли получить такого же помощника на другом компьютере без повторного обучения?</p>'+
        board(`${row(['Аня · дождь','Аня · солнце'],option(d.weather,2),'weather')}
          <div class="nn-heads">${memory('А',left(),n?'Обучен · 6 шагов':'Начальные веса')}${memory('Б',right(),n===4?'Веса в памяти':n===3?'Файл на диске':'Нет файла')}</div>
          ${n>=2?`<div class="nn-file"><b>Файл весов · 7 чисел</b><samp>${vectorString(left())}</samp>${note('Погода и шесть имён. На экране числа округлены.')}</div>`:''}
          <p>${tips[n]}</p>
          ${actions(n<4?mainAction(...steps[n]):mainAction('compare','Сравнить ответы'))}
          ${n===4?note(`Сверено сообщений · ${Number(!!d.sun)+Number(!!d.rain)} из 2`):''}`)+
        (done?explain('На одинаковом входе получились одинаковые шансы. Дождь сменился солнцем, и ответ изменился при тех же весах. Такой запуск готовой модели называют <b>выводом</b> (inference). Для изменения самих весов нужен отдельный шаг обучения.',true):
          d.rain||d.sun?explain('Шансы совпали. Измени погоду в сообщении и сравни ещё раз.'):'')+
        more('А где знания и исходные документы?', '<p>После обучения остаются параметры. У большой модели связи обычно распределены по многим числам. Найти факт в весах по номеру страницы обычно нельзя. Тексты могут храниться отдельно. Веса не содержат обычной папки с оригиналами, но сеть способна дословно запомнить отдельные отрывки.</p>')
    },id=>{
      if(id.startsWith('weather'))d.weather=last(id)
      else if(id==='compare'){
        if(same()){
          d[d.weather===1?'sun':'rain']=true
          if(d.sun&&d.rain)finish()
        }
      }else{
        if(id==='write')d.file=JSON.stringify(left())
        if(id==='send')d.copy=d.file
        if(id==='load'){
          try{d.right=JSON.parse(d.copy)}catch{d.right=null}
          if(!validWeights(d.right)||!same()){
            d.stage=1
            delete d.right
            return
          }
        }
        d.stage=option(d.stage,5)+1
      }
    })
  }

  function inspectTraining({root,d,save}){
    runExperiment(root,d,save,({start,add,choices,slider,finish})=>{
      const panel=start('Какие числа сохранила сеть?', 'Открой снимки обучения. Сравни вклад погоды и имени, а потом смени только сообщение.')
      const faults=choices(panel,'faults','Данные',['Верные образцы','Две ошибки'])
      const count=slider(panel,'count','Шаги обучения',0,40,2)
      const example=choices(panel,'example','Сообщение',['Аня · дождь','Аня · солнце','Боря · дождь','Боря · солнце'])
      const display=add(panel,'div','','nn-inspector')
      const result=finish('Это настоящий расчёт одного нейрона по семи числам. Для обработки текста здесь вручную заданы входы. Большая сеть учится находить признаки в тексте сама.')
      const shelf=add(root,'div','','nn-faq')
      const questions=[
        ['Что изменяется при обучении?', 'Из суммы сигналов получаем шанс зонта от 0 до 1 с помощью плавной функции — сигмоиды. Для каждого образца берём минус логарифм шанса нужной вещи. Чем ниже шанс нужной вещи, тем больше ошибка. Затем усредняем ошибки. Для поправки веса умножаем разность цели и прогноза на вход, усредняем по шести случаям и умножаем на размер шага 2. При нулевом входе этот пример на вес не влияет.'],
        ['Что входит в файл модели?', 'В файле весов лежат массивы чисел и сведения об их форме. Большие наборы делят на несколько файлов. Для запуска также нужны описание устройства сети, программа вычислений и совместимый способ разбора текста на токены. Файлы можно скопировать на другой сервер, там загрузить числа в память одного или нескольких устройств и пользоваться копией.'],
        ['Где записан конкретный факт?', 'В опыте мы сами назначили вес имени. В большой сети один факт обычно зависит от многих чисел, и одно число влияет на разные ответы. Исследователи могут найти важные для факта участки, но общего адреса вроде «страница 35» нет. Модель может запомнить текст дословно. Исходные документы и обучающие материалы могут храниться отдельно от модели.'],
        ['Что остаётся после обучения и после чата?', 'После обучения можно сохранить полученные параметры и служебные данные для продолжения тренировки. В обычном чате программа вычисляет ответ с уже готовыми весами. Новая реплика меняет доступный текст, приложение может сохранить переписку. Для изменения весов понадобится отдельный процесс с обучающими данными и расчётом поправок.'],
        ['Как помогают видеокарты и вычислительные центры?', 'Многие умножения можно выполнять одновременно. Графический процессор (GPU) рассчитан на большие группы таких операций. Для крупных сетей нужны ещё быстрая память, связь между устройствами, питание и охлаждение. Поэтому много ускорителей объединяют в вычислительных центрах. Наша маленькая сеть обходится браузером.']
      ]
      shelf.innerHTML=questions.map(([q,a])=>more(q,`<p>${a}</p>`)).join('')+
        more('Сколько умножений можно выполнить одновременно?',`<p>Возьмём слой из 64 нейронов с 64 входами у каждого. Это 4096 умножений.</p>
          <div class="nn-workers"></div>`)
      const workers=shelf.querySelector('.nn-workers')
      const lanes=choices(workers,'lanes','Сколько умножений одновременно',['По одному','По 64','По 1024'])
      const rounds=add(workers,'p','','small')
      return ()=>{
        const steps=count(), i=example()
        const s=sample(Math.floor(i/2),i%2?-1:1)
        const {train,test,w}=benchmark(faults()?bothErrors:0,steps)
        const p=predict(w,s)
        const weather=w[0]*s.weather, person=w[s.person+1]
        display.innerHTML=`<div class="nn-file"><b>Вес погоды и шесть весов имён</b><samp>${vectorString(w)}</samp></div>
          ${note('Имена по порядку · '+names.join(', '))}
          <div class="nn-metrics"><span>От погоды <b>${dec(weather)}</b></span><span>От имени <b>${dec(person)}</b></span><span>Сумма <b>${dec(weather+person)}</b></span></div>
          ${forecasts(p)}
          ${note(`Средняя ошибка · учёба ${dec(train.error,3)}, проверка ${dec(test.error,3)}.`)}`
        result.textContent=!steps?'При нулевых весах оба ответа равновероятны. Добавь шаги обучения.':
          Math.abs(person)>Math.abs(weather)?'Имя влияет сильнее погоды. Сравни ожидания для одного имени в дождь и на солнце. С испорченными данными сеть может запомнить, кто что взял, и плохо угадывать в другой день.':
          'Смена сообщения меняет вклады. Сами веса сохраняются. Передвигай ползунок, чтобы увидеть, какие веса получаются после разного числа шагов обучения.'
        rounds.textContent=`Для одних умножений нужно групп по времени · ${4096/[1,64,1024][lanes()]}. Это пример параллельного счёта без сложения и передачи данных. Время работы реальной сети по нему предсказать нельзя.`
      }
    })
  }
  function diagnose(ctx){
    const {d}=ctx
    const tasks=[
      ['Вчера поменяли время отправления. Помощник называет старое время из расписания.',0,
        'Замени устаревшее расписание. Проверь два рейса на новую дату и попроси показать строку с временем. Для часто меняющихся фактов удобен обновляемый источник.'],
      ['Время верное, но отчёт на три страницы. В задаче не указали, что нужен один абзац.',1,
        'Задай объём и покажи образец. Сравни два варианта инструкции на одинаковых запросах. Так можно проверить формат без изменения весов.'],
      ['На сотнях похожих задач Луми путает категории писем. Источники проверены. Инструкция и примеры в запросе уже испытаны. Есть проверенные пары «письмо и категория».',2,
        'Можно испытать дообучение на размеченных письмах, если их разрешено использовать. Сравни исходную и новую версии на отложенных письмах. Эффект заранее неизвестен.']
    ]
    trial(ctx,()=>{
      const n=option(d.task,3)
      const [s,goal,why]=tasks[n]
      const ok=d.pick===goal
      return `<h1>Нужно ли менять веса?</h1>
        <p>Выбери первый полезный опыт для каждой жалобы. Посмотри, как проверить, помогла ли правка.</p>
        ${board(`${row(['Расписание','Объём','Сортировка'],n,'task')}<p>${s}</p>
          ${row(['Обновить источник','Уточнить просьбу','Испытать дообучение'],d.pick,'fix')}`)}
        ${d.pick!=null?explain(ok?why:['Если источник останется старым, откуда возьмётся новое время?','Где помощник мог узнать требуемый объём?','Проверь, что уже испытали и какие размеченные примеры есть в запасе.'][n],ok):''}
        ${note('Решения для вымышленных ситуаций. В рабочей системе полезно сначала воспроизвести ошибку, затем менять по одному условию.')}`
    },id=>{
      if(id.startsWith('task')){d.task=last(id);delete d.pick}
      else d.pick=last(id)
    })
  }
})()
