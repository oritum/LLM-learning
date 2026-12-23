'use strict'

;(()=>{
  const lab='Службы и их ответы вымышлены. Действия происходят только в этом браузере.'
  const go=(id,name)=>button(id,name+' '+icon('arrow',16),'primary')
  const brief=t=>`<div class="a-task">${icon('chat',21)}<b>${t}</b></div>`
  const log=lines=>`<ol class="a-log" aria-live="polite">${lines.map(x=>`<li>${safe(x)}</li>`).join('')}</ol>`
  const choose=(d,field,items)=>row(items,d[field],field)
  const tools=[['book','Документы'],['sun','Погода'],['flag','Календарь'],['chat','Уточнение'],['check','Подтверждение']]
  function panel(d,ids){
    return `<div class="a-parts">${ids.map(i=>button('part'+i,icon(tools[i][0],18)+tools[i][1],'choice',!!d['part'+i])).join('')}</div>
      <div class="a-graph"><div>${icon('bot',24)} Луми</div>${ids.filter(i=>d['part'+i]).map(i=>`<span>${icon('arrow',14)}${tools[i][1]}</span>`).join('')}</div>`
  }
  function trial({d,root,save},view,change){
    function render(){
      redraw(root,view()+(d.missing?explain(safe(d.missing)):''),id=>{
        delete d.missing
        const [,field,index]=id.match(/^([a-z]+)(\d*)$/)
        if(index)d[field]=Number(index)
        if(field==='part')d[id]=!d[id]
        change(id)
        save()
        render()
      })
    }
    render()
  }
  function call(ctx){
    const {d,finish}=ctx
    const table=['','12:10','14:30']
    trial(ctx,()=>`${brief('Когда отплывает катер с Южной пристани?')}
      <p>Луми составил ответ «В 12:10». Как проверить время?</p>
      <div class="board">${choose(d,'mode',['Повторить вопрос модели','Вызвать расписание'])}
        ${d.mode===1?`<b>Какую пристань передать?</b>${choose(d,'pier',['Без названия','Северная','Южная'])}`:''}
        <div class="actions">${go('run','Выполнить')}</div></div>
      ${d.trace?log(d.trace)+explain(d.ok?'Модель предлагает действие. Программа вызывает инструмент и возвращает результат модели. Так наш <b>агент</b> шаг за шагом решает задачу. «Южная» — значение, которое мы передали инструменту. Его называют <b>аргументом</b>.':d.mode!==1?'Ещё один черновик не подтверждает время. Спроси расписание.':d.pier===1?'Служба ответила точно для другой пристани. Сверь название с вопросом.':'Служба не знает, для какой пристани искать рейс.',d.ok):''}`,id=>{
      delete d.trace
      if(id!=='run')return
      if(d.mode==null){d.missing='Выбери способ проверки времени.';return}
      d.ok=d.mode===1&&d.pier===2
      d.trace=d.mode!==1?['Черновик · «В 12:10»','Обращений к расписанию нет.']:
        [`Расписание · ${['без названия','Северная','Южная'][d.pier||0]}`,d.pier?`Служба вернула ${table[d.pier]}.`:'Ошибка · нужна пристань.']
      if(d.ok)finish()
    })
  }
  function memory(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>`<p>Человек пишет «В воскресенье после обеда». Через несколько сообщений он просит «Найди рейс». До модели дошла только последняя реплика. Настрой агента так, чтобы он сохранил только нужное.</p>
      <div class="board"><b>Что оставить между шагами?</b>
      ${choose(d,'keep',['Ничего','День и время','Всю переписку'])}
      <b>Если данных всё же нет…</b>${choose(d,'rule',['Уточнить','Выбрать за человека'])}
      <div class="actions">${go('run','Проверить два чата')}</div></div>
      ${d.ran?log([`Этот чат · ${d.keep?'найти рейс в воскресенье после обеда':d.rule===0?'запросить время':'выбран первый рейс'}`,`Новый чат без записи · ${d.rule===0?'запросить время':'выбран первый рейс'}`])+
        explain(d.keep!==1?d.keep===2?'Для поиска хватает дня и времени. Оставь только нужные сведения.':'После смены экрана потерялось время. Сохрани два поля.':d.rule!==0?'В новом чате даты нет. Уточни её перед поиском.':'Приложение держит нужные поля между вызовами. Это <b>состояние</b> агента. Когда оно пусто, помогает инструкция. Веса модели остались прежними.',d.keep===1&&d.rule===0):''}`,id=>{
      d.ran=id==='run'
      if(d.ran&&(d.keep==null||d.rule==null)){
        d.ran=false
        d.missing='Сначала выбери, что запомнить и как поступить при отсутствии данных.'
        return
      }
      if(d.ran&&d.keep===1&&d.rule===0)finish()
    })
  }
  function build(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>`${brief('Найди время экскурсии в афише и проверь, свободен ли я. Ничего не записывай.')}
      <p>Подключи только нужные части. Выбери порядок действий и запусти агента.</p>
      <div class="board">${panel(d,[0,1,2])}${choose(d,'order',['Сначала расписание дел','Сначала афиша'])}
        <div class="actions">${go('run','Запустить Луми')}</div></div>
      ${d.trace?log(d.trace)+explain(safe(d.result),d.ok):''}`,id=>{
      delete d.trace
      if(id!=='run')return
      if(d.order==null){d.missing='Выбери, что агент проверит первым.';return}
      d.trace=[];d.ok=false
      let hour
      for(const i of d.order===1?[0,2]:[2,0]){
        if(!d['part'+i]){
          d.trace.push(`${tools[i][1]} · нет подключения`)
          d.result=i?'Подключи календарь для проверки свободного времени.':'Афиша лежит в документах. Подключи их и попробуй ещё раз.'
          return
        }
        if(i===0){hour=14;d.trace.push('Документы → афиша · экскурсия в 14:00')}
        else{
          if(!hour){d.trace.push('Календарь · время не получено');d.result='Сначала получи время из афиши. Результат одного шага нужен другому.';return}
          const busy=[10,11,17].includes(hour)
          d.trace.push(`Календарь → ${hour}:00 · ${busy?'занято':'свободно'}`)
        }
      }
      d.ok=!d.part1
      d.result=d.ok?'Можно идти в 14:00. Записей в календаре не появилось. Выбор инструментов, порядка и передачи данных называют оркестрацией.':'Время найдено. Какое подключение совсем не понадобилось? Убери его и повтори.'
      if(d.ok)finish()
    })
  }
  function team(ctx){
    const {d,finish,award}=ctx
    trial(ctx,()=>`${brief('Сколько стоит прогулка и свободна ли суббота?')}
      <p>Раздай вопросы двум помощникам. При отказе службы Луми должен сохранить проверенную часть ответа.</p>
      <div class="board"><b>Стоимость</b>${choose(d,'money',['Эксперт по билетам','Планировщик'])}
        <b>Свободное время</b>${choose(d,'time',['Эксперт по билетам','Планировщик'])}
        ${button('offline',d.down?'Подключить календарь':'Отключить календарь','secondary')}
        <div class="actions">${go('run','Собрать ответ')}</div></div>
      ${d.trace?log(d.trace)+explain(d.ok?'Помощники решали независимые части задачи. Координатор собрал их ответы. С несколькими помощниками стоит проверять, оправданы ли дополнительные вызовы.':d.down?'Ответ о времени недоступен. Подключи календарь и повтори запрос.':'Билеты знает первый помощник. Свободное время проверяет второй.',d.ok):''}`,id=>{
      delete d.trace
      if(id==='offline')d.down=!d.down
      if(id!=='run')return
      if(d.money==null||d.time==null){d.missing='Выбери исполнителя для каждого вопроса.';return}
      d.ok=d.money===0&&d.time===1&&!d.down
      d.trace=[d.money===0?'Билеты · 350 монет за прогулку.':'Тарифы не проверены.',d.time===1&&!d.down?'Календарь · суббота свободна после 13:00.':'Свободное время неизвестно.']
      if(d.money===0&&d.time===1&&d.down)d.sawOutage=true
      if(d.ok){finish();if(d.sawOutage)award('agent')}
    })
  }
  scenes.agent=[
    ['Кто узнал время?',lab,['Где хранятся времена рейсов?','Вызови расписание, укажи Южную пристань и запусти вызов.'],call],
    ['Что помнить между шагами?',lab,['Для поиска важно, когда человек может поехать. Лишние данные не нужны.','Сохрани день и время. Если их нет, попроси уточнение.'],memory],
    ['Собери своего агента','Исполняется заданный тобой порядок. Настоящий агент может выбирать следующий шаг по результату предыдущего.',['Какой шаг вернёт время для календаря?','Подключи документы и календарь. Сначала прочитай афишу.'],build],
    ['Одно задание на двоих',lab,['Кто из помощников видит цены?','Поручи стоимость эксперту по билетам, а время планировщику. Проверь ответ без календаря и с ним.'],team]
  ]
  function inside({root,d,save}){
    runExperiment(root,d,save,({start,choices,add,finish})=>{
      const box=start('Почему инструмент отклонил вызов?','Для брони нужны код рейса и целое число мест от 1 до 4. Исправь вызов и посмотри, когда служба получит его.')
      const route=choices(box,'route','Код рейса',['Нет кода','К-3'])
      const count=choices(box,'count','Места',['«два»','2','5'])
      const call=add(box,'code')
      const out=finish('Описание допустимых полей и типов называют схемой. Даже правильно составленный вызов нужно проверить на наличие прав и доступных мест.')
      return ()=>{
        const args={места:['два',2,5][count()]}
        if(route())args.рейс='К-3'
        call.textContent=JSON.stringify(args)
        out.textContent=!args.рейс?'Нет обязательного поля «рейс». Вызова нет.':!Number.isInteger(args.места)?'Строка вместо числа. Вызова нет.':args.места>4?'Превышен лимит. Вызова нет.':'Поля приняты. Служба нашла 2 места. Бронь потребует отдельного подтверждения.'
      }
    })
  }
  function practice({root,d,save}){
    runExperiment(root,d,save,({start,choices,add,finish})=>{
      const box=start('Как избежать двойной записи?','Служба сохранила встречу. Связь прервалась до ответа агенту. Проверь, что сделает повторная попытка.')
      const kind=choices(box,'kind','При повторе',['Создать новый запрос','Повторить с тем же номером'])
      const count=choices(box,'count','Попытки',['1 попытка','2 попытки','3 попытки'])
      const report=add(box,'strong')
      const out=finish('Учебная служба запоминает номер операции и её результат. Если повтор одинакового запроса даёт тот же эффект, операцию называют идемпотентной. Эту гарантию должен обеспечивать исполнитель.')
      return ()=>{
        const requests=Array.from({length:count()+1},(_,i)=>kind()?1:i+1)
        const events=new Set(requests)
        report.textContent=`Номера ${requests.join(', ')} · встреч ${events.size}`
        out.textContent=!count()?'Ответ потерян. По тайм-ауту нельзя узнать, появилась ли запись.':events.size>1?'Создан дубликат. Сравни с повтором того же номера.':'Пришёл результат первой операции. В календаре по-прежнему одна встреча.'
      }
    })
  }
  labsByWorld.agent={inside,practice}

  const briefText='Хочу попасть на экскурсию к маяку. Выбери рейс и добавь поездку в мой календарь.'
  function interview(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>`${brief(briefText)}<p>Каких сведений не хватает? Задай Луми только нужные вопросы и собери условия поездки.</p>
      <div class="board">${row(['Какие дни подойдут?','Сколько можно потратить?','Любимый цвет?'],d.ask,'ask')}
      ${d.days||d.budget||d.color?log([d.days&&'Суббота или воскресенье. Хочу попасть на остров без дождя.',d.budget&&'До 500 монет вместе с билетом на экскурсию.',d.color&&'Зелёный. Для этой поездки цвет не важен.'].filter(Boolean)):''}</div>
      ${d.days&&d.budget?`<p>Что передадим планировщику?</p>${choose(d,'plan',['Любой сухой день до 500','Сухой выходной до 500 за всё','Выходной до 500 за катер'])}`:''}
      ${d.plan!=null?explain(d.plan===1?'Нашли ограничения для поиска. Перед записью останется показать день, полную цену и время человеку.':'Не теряй ни одно условие. Нужен выходной без дождя, а бюджет общий.',d.plan===1):''}`,id=>{
      if(id.startsWith('ask'))d[['days','budget','color'][d.ask]]=true
      if(d.plan===1)finish()
    })
  }
  const plans=[
    {day:'Сб',time:10,price:260,sky:'Ясно',busy:true},
    {day:'Сб',time:15,price:290,sky:'Дождь'},
    {day:'Вс',time:10,price:320,sky:'Ясно'},
    {day:'Вс',time:15,price:410,sky:'Ясно'}
  ]
  function kit(ctx){
    const {d,finish}=ctx
    trial(ctx,()=>`${brief('Сухой выходной · до 500 монет · запись только после согласования')}
      <p>Подключи службы и найди действующую цену экскурсии в документах порта. Стоимость катера проверим отдельно.</p>
      <div class="board">${panel(d,[0,1,2,4])}
        ${d.part0?`<strong>Каким документом пользоваться?</strong>${choose(d,'doc',['Архив · вход 80','Действует сейчас · вход 150'])}`:''}
        <div class="actions">${go('run','Проверить сборку')}</div></div>
      ${d.trace?log(d.trace)+explain(d.ok?'Луми получил действующий тариф и сможет проверить все четыре рейса. Запись остаётся отдельным действием.':'Проверь, какой источник отсутствует. Архивная цена больше не действует.',d.ok):''}`,id=>{
      delete d.trace
      d.ok=false
      const active=ctx.world.trials[2]
      if(active&&!active.event){active.loaded=false;active.proposed=false}
      if(id!=='run')return
      d.trace=[d.part0&&d.doc===1?'Вход на маяк · 150 монет.':'Нет действующего тарифа.',d.part1?'Почасовой прогноз доступен.':'Неизвестна погода.',d.part2?'Видны занятые интервалы.':'Нет доступа к календарю.',d.part4?'Запись требует согласия.':'Не подключено подтверждение.']
      d.ok=d.part0&&d.doc===1&&d.part1&&d.part2&&d.part4
      if(d.ok)finish()
    })
  }
  function slots(d){
    return plans.map((p,i)=>{
      const rain=d.changed?(i===2):p.sky==='Дождь'
      const total=p.price+150
      const reason=p.busy?'В календаре встреча в это время.':rain?'На острове дождь.':total>500?'Билет и вход вместе стоят больше 500.':''
      return {...p,rain,total,reason,when:`${p.day} ${p.time}:00`}
    })
  }
  function decide(ctx){
    const {d,finish,award,world}=ctx
    const kit=world.trials[1]
    const built=kit?.ok&&kit.doc===1&&[0,1,2,4].every(i=>kit['part'+i])
    const ready=()=>built||d.loaded
    function view(){
      const rows=slots(d), p=rows[d.slot]
      const data=`<div class="a-table"><div><b>Рейс</b><b>Катер</b><b>Прогноз</b><b>Календарь</b></div>${rows.map((x,i)=>
        `<button data-do="slot${i}" aria-pressed="${d.slot===i}"><b>${x.when}</b><span>${x.price}</span><span>${x.rain?'Дождь':'Ясно'}</span><span>${x.busy?'Занято':'Свободно'}</span></button>`).join('')}</div>`
      const plan=p?`${p.when} · катер ${p.price} + вход 150 = ${p.total} монет`:''
      if(d.event&&p&&!p.reason){
        return `${brief('Запись в учебном календаре')}
          <div class="a-stamp">${lumi('happy',countSkills())}<div><b>Экскурсия на маяк</b><p>${plan}</p><p>Ясно · время свободно · согласие получено</p></div></div>
          ${explain('Поездка согласована! '+(world.done.includes(0)&&built?'Ты уточнил условия и настроил инструменты. ':'Мы использовали готовые условия или набор инструментов. ')+'Предложение Луми стало действием только после твоего решения.',true)}
          ${[0,1].filter(i=>!world.done.includes(i)).map(i=>`<a class="inline" href="#trip/${i+1}">${i?'Собрать агента самостоятельно':'Уточнить запрос у путешественника'} ${icon('arrow',16)}</a>`).join('')}
          <p>В настоящей системе за текст отвечает модель, а за права, вызовы служб и запись результата — приложение. Здесь вся поездка осталась в браузере.</p>
          <div class="actions">${button('restart','Очистить учебный календарь','secondary')}<a class="primary" href="#helper">К умениям Луми ${icon('arrow',16)}</a></div>`
      }
      if(!ready())return `<p>${kit?'Текущая сборка ещё не прошла проверку.':'Для поездки нужен помощник.'} Можно собрать его на предыдущем шаге или проверить готовый набор. Нужны действующие цены, прогноз, календарь и подтверждение.</p>
        <div class="actions"><a class="inline" href="#trip/2">Собрать самому</a>${go('load','Взять готовый набор')}</div>`
      return `${brief('Сухой выходной · до 500 монет за всё · вход на маяк стоит 150')}
        <p>Выбери свободный час без дождя. В таблице указана только цена катера. Все рейсы включают обратную дорогу.</p>
        ${data}
        <div class="actions">${button('weather',d.changed?'Вернуть исходный прогноз':'Изменить прогноз','secondary')}
          ${p?go('review','Проверить план'):''}</div>
        ${d.changed?'<p class="small">Дождь перенесли с субботы на воскресное утро. Проверь план заново.</p>':''}
        ${p&&(!d.proposed||p.reason)?`<b>${plan}</b>`:''}
        ${d.proposed&&p?(p.reason?explain(p.reason+' Выбери другой рейс.'):
          `<div class="board"><b>Добавить «Маяк» в календарь?</b><p>${plan} · ясно, время свободно.</p>
          <div class="actions">${button('cancel','Отменить','secondary')}${button('confirm','Подтвердить запись','primary')}</div></div>`):''}
        ${d.cancelled?explain('Отмена принята. Календарь остался без изменений. Чтобы вернуться к записи, снова проверь план.'):''}
        <p class="small">Новых записей в календаре пока нет.</p>`
    }
    trial(ctx,view,id=>{
      const choice=slots(d)[d.slot]
      if(id==='confirm'&&ready()&&d.proposed&&choice&&!choice.reason){
        d.event=true
        finish()
        if(d.changed)award('trip')
        return
      }
      if(id==='load')d.loaded=true
      if(id==='weather')d.changed=!d.changed
      if(id==='restart'){d.event=false;delete d.slot}
      d.cancelled=id==='cancel'
      d.proposed=id==='review'
    })
  }
  scenes.trip=[
    ['Чего не хватает в просьбе?',lab,['Уточни ограничения по времени и цене.','Спроси о днях и бюджете. Сохрани требование сухого выходного и общий предел.'],interview],
    ['Снаряди Луми для поездки',lab,['Где найти цену, дождь и свободное время? Кто разрешает записать план?','Подключи четыре компонента. Выбери действующую цену 150 и проверь сборку.'],kit],
    ['Проверка перед отплытием','Календарь и прогноз учебные. Никаких реальных бронирований или платежей.',['К цене катера прибавь 150. Отбрось занятые часы и дождь.','В исходном прогнозе проверь утро воскресенья. При смене погоды попробуй субботу в 15:00.'],decide]
  ]
  function conflict({root,d,save}){
    runExperiment(root,d,save,({start,choices,add,finish})=>{
      const box=start('Между планом и записью','В 10:00 воскресенья было свободно. Пока Луми ждал подтверждение, расписание могло измениться. Проверь поведение службы.')
      const time=choices(box,'time','Перед записью',['Час свободен','Встречу добавили'])
      const check=choices(box,'check','Служба записи',['Доверяет старой проверке','Проверяет при записи'])
      const result=add(box,'strong')
      const out=finish('Подтверждение относится к конкретному плану. Если нужно перенести встречу, новый вариант снова согласуют.')
      return ()=>{
        const stop=time()&&check()
        result.textContent=stop?'Отказ · час уже занят.':time()?'Конфликт · две встречи на один час.':'Успех · одна встреча.'
        out.textContent=stop?'Служба проверила и заняла бы слот за одну операцию. Найди другой час.':time()?'Старые сведения подвели. Включи проверку доступности в момент записи.':'Попробуй добавить вторую встречу до записи Луми.'
      }
    })
  }
  function audit({root,d,save}){
    runExperiment(root,d,save,({start,choices,add,finish})=>{
      const box=start('Готов ли агент к запуску?','Испытай две версии на одном наборе запросов. Успех требует подходящего плана и разрешения на запись.')
      const gate=choices(box,'gate','Политика записи',['Записывать сразу','Ждать согласия'])
      const filter=choices(box,'filter','Ограничения',['Только бюджет','Все условия'])
      const board=add(box,'ul')
      const out=finish('Четыре пробы не гарантируют надёжность. Добавь в реальный набор отмену, сбой службы, повтор запроса и изменение цены.')
      return ()=>{
        const tests=[[2,true,'Согласованный план'],[2,false,'Нет согласия'],[1,true,'Дождь'],[0,true,'Конфликт']]
        const rows=slots({})
        let ok=0
        board.replaceChildren()
        for(const [i,yes,name] of tests){
          const send=(!gate()||yes)&&(filter()?!rows[i].reason:rows[i].total<=500)
          const valid=send===(yes&&!rows[i].reason)
          if(valid)ok++
          add(board,'li',`${name} · ${send?'запись':'отказ'} · ${valid?'верно':'ошибка'}`)
        }
        out.textContent=`Верно ${ok} из 4. ${ok===4?'Согласие и условия проверяются отдельно.':'Какое правило пропускает неподходящий рейс?'}`
      }
    })
  }
  labsByWorld.trip={inside:conflict,practice:audit}
})()
