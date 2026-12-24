'use strict'

;(() => {
  scenes.ask = [
    ['Что Луми додумал?', 'Черновик собирается из готовых частей. Чего нет в просьбе, Луми берёт из привычного письма.',
      ['Прочитай черновик по частям. Что из этого было в твоей просьбе?', 'Добавь адресата, время и место. Потом вспомни, что стояло на их месте сначала.'], guesses],
    ['Какие примеры показать?', 'Луми по порядку примеряет пять простых правил и берёт первое, которое подходит к обоим примерам.',
      ['Чем похожи выбранные сообщения, а чем отличаются? Луми видит и то и другое.', 'Возьми два сообщения про билет, сегодняшнее и пятничное. Что в них разное?'], examples],
    ['Разреши не знать', 'Карточка заполняется по правилам игры. Настоящая модель может ошибиться и с текстом перед глазами.',
      ['Какие сведения есть в объявлении, а какую строку заполнить нечем?', 'Покажи Луми объявление, разреши ответ «не указано» и попроси три строки.'], gaps],
    ['Что сказать, если ответ не подошёл?', 'Браузер считает слова в приглашении и ищет в нём время и место.',
      ['Какое условие не выполнено? Назови именно его. Замечаний всего три.', 'Попроси добавить время и сократить текст. Слова «сделай лучше» могут испортить то, что уже хорошо.'], repair]
  ]

  // Keep only selections in saved progress. Lumi's answers are derived anew from them.
  function trial({ root, save }, view, act) {
    function paint() {
      redraw(root, view(), id => {
        act(id)
        save()
        paint()
      })
    }
    paint()
  }
  const index = (value, length, fallback = -1) => Number.isInteger(value) && value >= 0 && value < length ? value : fallback
  const note = (label, text) => `<div class="rs-note"><span>${label}</span><b>${text}</b></div>`
  const actions = content => `<div class="actions">${content}</div>`
  const group = (label, options, selected, prefix) => `<div class="ask-group" role="group" aria-label="${label}"><b>${label}</b>${row(options, selected, prefix)}</div>`

  // What the reader adds, what the draft says then, and what Lumi guesses otherwise.
  const details = [
    ['Саше, моему другу', 'Привет, Саша!', 'Уважаемые коллеги!', 'кому'],
    ['в субботу в 12:00', 'в субботу в 12:00', 'завтра в 10:00', 'когда'],
    ['у маяка', 'у маяка', 'в переговорной', 'где'],
    ['Саша любит синий цвет']
  ]
  function guesses(ctx) {
    const { d, finish } = ctx
    const added = () => index(d.added, 16, 0)
    const has = i => Boolean(added() & (1 << i))
    const missing = () => [0, 1, 2].filter(i => !has(i))
    trial(ctx, () => {
      const [greeting, time, place] = details.map(([, told, guess], i) => has(i) ? told : `<mark>${guess}</mark>`)
      const request = details.slice(0, 3).filter((_, i) => has(i)).map(([text]) => text).join(', ')
      const left = missing()
      const cause = index(d.cause, 2)
      const why = [
        'Саша прочитает «Уважаемые коллеги!» и решит, что сообщение не ему. Кому ты пишешь?',
        'Луми зовёт на завтра к десяти. Дня и часа в просьбе не было.',
        'Переговорную Луми добавил сам. Где вы встречаетесь?'
      ][left[0]]
      return `<p>Ты хочешь позвать друга Сашу на прогулку к маяку, в субботу в полдень. Луми получил короткую просьбу и сразу написал черновик. Добавь то, чего он не знал.</p>
        <div class="board">
          ${note('Твоя просьба', `Напиши сообщение о встрече${request ? ': ' + request : ''}.${has(3) ? ' ' + details[3][0] + '.' : ''}`)}
          <div class="choices" role="group" aria-label="Что добавить к просьбе">${details.map(([text], i) => button('add' + i, text, 'choice', has(i))).join('')}</div>
          ${note('Черновик Луми', `${greeting} Встречаемся ${time} ${place}.`)}
          <p class="small">${left.length ? `Луми додумал сам: ${left.map(i => details[i][3]).join(', ')}.` : 'Догадок в черновике не осталось.'}</p>
          ${actions(button('send', 'Отправить', 'primary'))}
        </div>
        ${d.sent && left.length ? explain(why) : ''}
        ${d.sent && !left.length ? `<p>Откуда в первом черновике взялись «уважаемые коллеги» и десять утра?</p>
          ${row(['Луми заглянул в календарь', 'Так чаще пишут о встречах'], cause, 'cause')}
          ${cause < 0 ? '' : explain(cause === 1
            ? `Верно. Календаря Луми не видел, поэтому взял то, что в таких сообщениях встречается чаще всего.${has(3) ? ' А любимый цвет Саши ничего не изменил, для этого сообщения он лишний.' : ''}`
            : 'Календаря у Луми здесь нет. Он видел только твою просьбу.', cause === 1)}` : ''}`
    }, id => {
      if (id.startsWith('add')) {
        d.added = added() ^ (1 << Number(id.at(-1)))
        d.sent = false
        delete d.cause
      } else if (id === 'send') d.sent = true
      else {
        d.cause = Number(id.at(-1))
        if (d.sent && !missing().length && d.cause === 1) finish()
      }
    })
  }

  const inbox = [
    { text: 'Катер сегодня. Потерял билет.', today: true, about: 'билет' },
    { text: 'Катер сегодня. Где причал?', today: true, about: 'причал' },
    { text: 'Катер в пятницу. Потерял билет.', today: false, about: 'билет' },
    { text: 'Катер в пятницу. Где причал?', today: false, about: 'причал' }
  ]
  const incoming = [
    { text: 'Катер сегодня. Забыл зонт.', today: true, about: 'вещи' },
    { text: 'Катер в пятницу. Забыл зонт.', today: false, about: 'вещи' }
  ]
  const rules = [
    ['всё срочно', () => true],
    ['всё подождёт', () => false],
    ['срочно, если про билет', m => m.about === 'билет'],
    ['срочно, если про причал', m => m.about === 'причал'],
    ['срочно, если катер сегодня', m => m.today]
  ]
  const urgency = urgent => urgent ? 'Срочно' : 'Подождёт'
  function examples(ctx) {
    const { d, finish } = ctx
    const shown = () => Array.isArray(d.shown) ? [...new Set(d.shown.filter(i => index(i, inbox.length) >= 0))].slice(-2) : []
    const fitting = () => rules.filter(([, rule]) => shown().every(i => rule(inbox[i]) === inbox[i].today))
    const solved = () => shown().length === 2 && incoming.every(m => fitting()[0][1](m) === m.today)
    trial(ctx, () => {
      const picked = shown()
      const fits = fitting()
      const ok = solved()
      const reason = index(d.reason, 2)
      return `<p>В порту сначала отвечают тем, у кого катер сегодня. Луми этого правила не знает. Покажи ему два готовых ответа, по которым он догадается сам.</p>
        <div class="board">
          <b>Готовые ответы · выбери два</b>
          <div class="rs-papers ask-examples">${inbox.map((m, i) => button('show' + i, `<b>${urgency(m.today)}</b><span>${m.text}</span>`, 'choice', picked.includes(i))).join('')}</div>
          ${actions(button('test', 'Проверить на новых сообщениях', 'primary'))}
          ${d.tested && picked.length === 2 ? `<div class="rs-trace ask-cases"><div><b>Новое сообщение</b><b>Луми</b><b>Нужно</b></div>${incoming.map(m => {
            const answer = fits[0][1](m)
            return `<div class="${answer === m.today ? '' : 'rs-miss'}"><span>${m.text}</span><span>${urgency(answer)}</span><span>${urgency(m.today)}</span></div>`
          }).join('')}</div>` : ''}
        </div>
        ${!d.tested ? '' : picked.length < 2 ? explain('В просьбе есть место для двух примеров. Выбери оба.') : ok ? `<p>Луми понял правило. Почему билет на сегодня и причал в пятницу научили бы его не тому?</p>
          ${row(['В этих сообщениях мало слов', 'В них разные и тема, и день'], reason, 'reason')}
          ${reason < 0 ? '' : explain(reason === 1
            ? 'Луми не узнал бы, что важнее, тема или день. В твоей паре тема одна, поэтому подошло одно правило. Готовые ответы внутри просьбы называют примерами, или <b>few-shot</b>. Веса модели от них не меняются, она продолжает узор из контекста.'
            : 'Слов хватает. Сравни два сообщения и посмотри, что в них отличается.', reason === 1)}` : explain(`К твоим примерам подошли сразу два правила: «${fits.map(([name]) => name).join('» и «')}». Луми взял первое. Как оставить только второе?`)}`
    }, id => {
      if (id.startsWith('reason')) {
        d.reason = Number(id.at(-1))
        if (solved() && d.reason === 1) finish()
        return
      }
      d.tested = id === 'test'
      delete d.reason
      if (id.startsWith('show')) {
        const i = Number(id.at(-1))
        d.shown = shown().includes(i) ? shown().filter(k => k !== i) : [...shown(), i].slice(-2)
      }
    })
  }

  function gaps(ctx) {
    const { d, finish } = ctx
    const choice = name => index(d[name], 2, 0)
    const ready = () => choice('source') && choice('honest') && choice('form')
    trial(ctx, () => {
      const source = choice('source')
      const honest = choice('honest')
      const lines = choice('form')
      const tell = index(d.tell, 2)
      const time = source ? 'суббота, 14:00' : honest ? 'не указано' : 'суббота, 11:00'
      const place = source ? 'у кассы' : honest ? 'не указано' : 'у фонтана'
      const price = honest ? 'не указано' : '300 монет'
      const story = source ? `Приходи в субботу в 14:00, сбор у кассы. ${honest ? 'Цена в объявлении не указана.' : 'Возьми с собой 300 монет!'}`
        : honest ? 'О времени, месте и цене ничего не указано.' : 'Приходи в субботу в 11:00 к фонтану. Возьми с собой 300 монет!'
      const why = !source ? honest ? 'Луми честно отметил пробелы. Но объявление он не видел, поэтому и ответить ему нечем.' : 'Луми не видел объявления и придумал всё: время, место и цену.'
        : !honest ? 'Время и место взяты из объявления. Цены там нет, но Луми не разрешили это сказать. Так появились 300 монет.'
        : 'Всё верно, но в сплошном тексте пробел легко пропустить. Попроси ответить по строкам.'
      return `<p>Друг спрашивает про экскурсию. Объявление у тебя в руках, а карточку для друга заполнит Луми. Настрой просьбу так, чтобы в ответ не попало ничего выдуманного.</p>
        <div class="board">
          ${note('Объявление', 'Экскурсия к маяку. Суббота, 14:00. Сбор у кассы.')}
          ${group('Что получит Луми', ['Только вопрос', 'Вопрос и объявление'], source, 'source')}
          ${group('Если сведений не хватает', ['Ничего не сказано', 'Писать «не указано»'], honest, 'honest')}
          ${group('Как ответить', ['Рассказом', 'Тремя строками'], lines, 'form')}
          ${actions(button('run', 'Спросить Луми', 'primary'))}
          ${d.ran ? note('Ответ Луми', lines ? `Время · ${time}<br>Место · ${place}<br>Цена · ${price}` : story) : ''}
        </div>
        ${d.ran && !ready() ? explain(why) : ''}
        ${d.ran && ready() ? `<p>Друг спрашивает, сколько взять денег. Что ответишь?</p>
          ${row(['Примерно 300 монет', 'Цены в объявлении нет, спрошу в кассе'], tell, 'tell')}
          ${tell < 0 ? '' : explain(tell === 1
            ? 'Пробел виден сразу, и понятно, что делать дальше. Такая просьба уменьшает число выдумок, но не отменяет проверки. Время и место тоже сверь с объявлением.'
            : 'В объявлении нет ни одной цены. Такое число можно только придумать.', tell === 1)}` : ''}`
    }, id => {
      const name = ['source', 'honest', 'form'].find(key => id.startsWith(key))
      if (name) {
        d[name] = Number(id.at(-1))
        d.ran = false
        delete d.tell
      } else if (id === 'run') d.ran = true
      else {
        d.tell = Number(id.at(-1))
        if (d.ran && ready() && d.tell === 1) finish()
      }
    })
  }

  const limit = 3
  const remarks = ['Сделай лучше', 'Добавь время, 14:00', 'Сократи до 12 слов', 'Укажи место сбора, у кассы']
  function invitation(said) {
    let time = false, place = true, long = true
    for (const n of said) {
      // A vague remark changes everything at once and loses what was fine.
      if (n === 0) [long, place] = [true, false]
      if (n === 1) time = true
      if (n === 2) long = false
      if (n === 3) place = true
    }
    const hour = time ? ' в 14:00' : ''
    return long
      ? `Дорогие друзья! Приглашаем вас на удивительную экскурсию к старому маяку. Она пройдёт в субботу${hour}${place ? ', собираемся у кассы' : ''}. Будет интересно!`
      : `Экскурсия к маяку в субботу${hour}.${place ? ' Сбор у кассы.' : ''}`
  }
  const countWords = text => text.match(/[а-яё0-9:]+/gi).length
  const conditions = text => [
    [`Не больше 12 слов, сейчас ${countWords(text)}`, countWords(text) <= 12],
    ['Есть время, 14:00', text.includes('14:00')],
    ['Есть место сбора', text.includes('у кассы')]
  ]
  function repair(ctx) {
    const { d, finish, award } = ctx
    const said = () => Array.isArray(d.said) ? d.said.filter(n => index(n, remarks.length) >= 0).slice(0, limit) : []
    const done = () => conditions(invitation(said())).every(([, ok]) => ok)
    trial(ctx, () => {
      const list = said()
      const text = invitation(list)
      const again = index(d.again, 2)
      const next = conditions(text).findIndex(([, ok]) => !ok)
      const over = !done() && list.length === limit
      const why = over ? 'Три замечания потрачены, а приглашение ещё не готово. Открой новый чат и называй только то, чего не хватает.'
        : list.at(-1) === 0 ? 'Луми добавил красоты и потерял место сбора. Он не знал, что именно тебе не понравилось.'
        : ['Текст всё ещё слишком длинный. Назови предел.', 'Длина в порядке. Но когда приходить?', 'Место сбора пропало. Попроси вернуть его.'][next]
      return `<p>Нужно приглашение не длиннее 12 слов, со временем и местом сбора. Первый ответ не подошёл. Исправь его, у тебя три замечания.</p>
        <div class="board">
          ${note(list.length ? `Версия ${list.length + 1}` : 'Первый ответ Луми', text)}
          <ul class="ask-checks">${conditions(text).map(([name, ok]) => `<li class="${ok ? 'ask-met' : ''}">${icon(ok ? 'check' : 'close', 16)}<span>${name}<span class="sr">${ok ? ', выполнено' : ', не выполнено'}</span></span></li>`).join('')}</ul>
          <div class="choices" role="group" aria-label="Замечание для Луми">${remarks.map((name, i) => done() || over ? button('say' + i, name).replace('<button', '<button disabled') : button('say' + i, name)).join('')}</div>
          ${actions(`<span>Осталось замечаний · ${limit - list.length}</span>${list.length ? button('reset', 'Новый чат', 'inline') : ''}`)}
        </div>
        ${list.length && !done() ? explain(why) : ''}
        ${done() ? `<p>Все условия выполнены. Как попросить в следующий раз, чтобы получилось сразу?</p>
          ${row(['Напиши хорошее приглашение на экскурсию', 'Приглашение до 12 слов: экскурсия к маяку, суббота, 14:00, сбор у кассы'], again, 'again')}
          ${again < 0 ? '' : explain(again === 1
            ? 'Всё, что ты уточнял по одному, теперь стоит в самой просьбе. Сохрани её и попробуй на другой экскурсии. Одна удача ещё не доказывает, что просьба сработает всегда.'
            : 'Слово «хорошее» каждый понимает по-своему. Луми снова не узнает ни времени, ни длины.', again === 1)}` : ''}`
    }, id => {
      if (id.startsWith('say')) {
        d.said = [...said(), Number(id.at(-1))]
        delete d.again
        if (done() && d.said.length === 2) award('ask')
      } else if (id === 'reset') {
        delete d.said
        delete d.again
      } else {
        d.again = Number(id.at(-1))
        if (done() && d.again === 1) finish()
      }
    })
  }

  // Deeper labs have their own saved state and never award a main-route skill.
  const lab = build => ({ root, d, save }) => runExperiment(root, d, save, build)
  const decimal = value => value.toFixed(1).replace('.', ',').replace('-', '−')

  labsByWorld.ask = {
    inside: lab(({ start, add, finish, choices }) => {
      const board = start('Как уточнение меняет первое слово?', 'Просьба «Напиши письмо» почти ничего не говорит. Добавь адресата и тон и следи за шансами первого слова. Что будет, если уточнения спорят?')
      add(board, 'b', 'Кому')
      const who = choices(board, 'who', 'Кому письмо', ['Не сказано', 'Другу', 'Директору'])
      add(board, 'b', 'Каким тоном')
      const tone = choices(board, 'tone', 'Тон письма', ['Не сказано', 'Весело', 'Официально'])
      const bars = add(board, 'div', '', 'g-bars ask-bars')
      const sums = add(board, 'p', '', 'small')
      const result = finish('Оценки и вклады придуманы для опыта. В настоящей модели их считает сеть с миллиардами весов. Просьба меняет вход, а сами веса остаются прежними.')
      // Score without details, then the contribution of every answer in the two groups.
      const words = [
        ['Уважаемый', 1.5, [0, -1.5, 1.5], [0, -1.5, 1.5]],
        ['Здравствуйте', 1.2, [0, -0.5, 0.5], [0, 0, 0.5]],
        ['Привет', 0.3, [0, 2.5, -2], [0, 1.5, -1.5]]
      ]
      return () => {
        const scores = words.map(([, base, person, mood]) => base + person[who()] + mood[tone()])
        const total = scores.reduce((sum, value) => sum + Math.exp(value), 0)
        const shares = scores.map(value => 100 * Math.exp(value) / total)
        bars.innerHTML = words.map(([word], i) => `<div><b>${word}</b><span class="meter"><i style="width:${shares[i]}%"></i></span><span>${Math.round(shares[i])} %</span></div>`).join('')
        sums.textContent = 'Оценки · ' + words.map(([word], i) => `${word} ${decimal(scores[i])}`).join(', ') + '. Softmax превращает их в доли.'
        const best = shares.indexOf(Math.max(...shares))
        result.textContent = !who() && !tone() ? 'Без уточнений впереди привычное вежливое начало. Другие слова тоже возможны.'
          : who() && tone() && who() !== tone() ? 'Уточнения спорят, и явного победителя нет. Модели приходится гадать, что для тебя важнее.'
          : `Теперь впереди «${words[best][0]}», ${Math.round(shares[best])} %. Уточнение сдвигает шансы, но обычно не доводит их до 100 %.`
      }
    }),
    practice: lab(({ start, add, finish, choices }) => {
      const board = start('Сработает ли просьба ещё раз?', 'Луми выписывает из сообщений имя и день приезда. На первом сообщении просьба сработала. Проверь её на двух других и добавь недостающие правила.')
      add(board, 'b', 'Если дня нет')
      const none = choices(board, 'none', 'Если дня нет', ['Не сказано', 'Писать «нет»'])
      add(board, 'b', 'Если дней два')
      const two = choices(board, 'two', 'Если дней два', ['Не сказано', 'Брать последний'])
      const table = add(board, 'div', '', 'rs-trace ask-cases')
      const result = finish('Сообщения придуманы. Для своей просьбы собери такой же набор. Добавь в него пустое сообщение, опечатку и другой язык.')
      const letters = [
        ['Это Аня, приеду в среду.', 'Аня, среда'],
        ['Это Борис, скоро буду.', 'Борис, нет'],
        ['Это Вера. Хотела в среду, но приеду в пятницу.', 'Вера, пятница']
      ]
      const days = { среду: 'среда', пятницу: 'пятница' }
      function extract(text) {
        const found = text.match(/среду|пятницу/g) || []
        // Without a rule Lumi takes the first day he sees, or the usual one.
        const day = found.length ? days[two() ? found.at(-1) : found[0]] : none() ? 'нет' : 'среда'
        return text.match(/Это ([А-Я][а-я]+)/)[1] + ', ' + day
      }
      return () => {
        const answers = letters.map(([text]) => extract(text))
        const right = letters.filter(([, expected], i) => answers[i] === expected).length
        table.innerHTML = '<div><b>Сообщение</b><b>Ответ Луми</b><b>Нужно</b></div>' + letters.map(([text, expected], i) =>
          `<div class="${answers[i] === expected ? '' : 'rs-miss'}"><span>${text}</span><span>${answers[i]}</span><span>${expected}</span></div>`).join('')
        result.textContent = `Верно ${right} из 3. ` + (right === 3 ? 'Просьба выдержала пропуск и две даты. Новые сообщения всё равно стоит проверять.'
          : !none() ? 'Борис дня не назвал, но Луми вписал привычную среду. Скажи, что делать с пропуском.'
          : 'Вера передумала, а Луми взял первый день. Скажи, какой из двух брать.')
      }
    })
  }
})()
