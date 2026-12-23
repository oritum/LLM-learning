'use strict'

;(() => {
  scenes.errors = [
    ['Какая деталь выдумана?', 'Билет, табло и ответ Луми придуманы для расследования.',
      ['Сначала отметь всё, чего нет на билете. Позже можно будет проверить догадки.', 'На билете есть время, но нет причала и цены. Какую из этих деталей опровергает табло?'], claims],
    ['Что выпало из разговора?', 'В опыте считаем целые сообщения. В настоящих моделях объём контекста измеряют в токенах.',
      ['Важны и время, и список рейсов. Найди сообщение, без которого можно выбрать катер.', 'Убери длительность пути. Запусти выбор снова и сравни, какие сведения попали в окно.'], windowCase],
    ['Встречаемся в семь', 'Сценарий показывает разницу между неясной просьбой и спором источников.',
      ['Кто знает, какое время имел в виду пассажир? Кто отвечает за место встречи?', 'Уточни время у пассажира. Открой последнюю сводку порта и сверь место.'], rendezvous],
    ['Кто остался на берегу?', 'Браузер распределяет пассажиров по местам. Вместимость каждой лодки одинакова.',
      ['В каждой лодке четыре места. Что будет с тринадцатым пассажиром?', 'Три лодки вмещают 12 человек. Для 13 нужна ещё одна. Проверь и обратный случай.'], boats]
  ]
  scenes.library = [
    ['Найди часы работы башни', 'Маленькая библиотека вымышлена. Даты и место действия относятся к игре.',
      ['Посмотри, о каком здании говорит страница и когда действует правило.', 'Открой «Башня · июнь». После обычного расписания есть отдельная строка для субботы.'], books],
    ['Куда пропала суббота?', 'Поиск берёт один отрывок с точным словом «башня». В этом опыте у Луми есть место для двух строк.',
      ['Проследи, какие строки видит Луми. Условие субботы должно остаться рядом с часами работы.', 'Отдели первую строку про билеты. Соедини вторую строку с третьей и передай отрывок.'], splitPage],
    ['Где оставить рюкзак?', 'Браузер считает совпадения и сравнивает условные векторы. Баллы показывают сходство.',
      ['Слово «рюкзак» есть в правиле про салон. Какими другими словами можно описать хранение вещей?', 'Сравни поиск по словам и по смыслу. Объедини их, чтобы учесть и хранение, и код К-7.'], findBags],
    ['Что подтверждает цитата?', 'Поиск выполняется здесь. Луми собирает ответ по шаблону из выбранной записи.',
      ['Проверь номер рейса и дату. Одного сходства с вопросом мало.', 'Для К-3 выбери июньскую строку о маяке и проверь ответ. Если номера рейса нет в библиотеке, оставь вопрос открытым.'], evidence]
  ]

  // Keep only selections and results in saved progress. Derive the evidence anew on each visit.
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

  function claims(ctx) {
    const { d, finish } = ctx
    const facts = ['Уходит в 18:30', 'От причала 6', 'Билет за 80 монет']
    const marked = () => index(d.tags, 8, 0)
    trial(ctx, () => {
      const matched = marked() === 6
      const checked = d.checked && matched
      const choice = index(d.wrong, 2)
      return `<p>Перед ответом Луми видел только билет. Отметь все детали его ответа, которые нельзя узнать по билету.</p>
        <div class="board">
          ${note('Билет на катер «Луч»', 'Отправление в 18:30')}
          <b>Ответ Луми</b>
          <div class="choices">${facts.map((text, i) => button('tag' + i, text, 'choice', marked() & (1 << i))).join('')}</div>
          ${checked ? note('Табло порта · «Луч»', 'Причал 2 · Билет за 80 монет') : actions(button('verify', 'Сверить с табло', 'primary'))}
        </div>
        ${d.checked && !matched ? explain(marked() & 1 ? 'Время указано на билете. Оставь отмеченными только неподтверждённые детали.' : 'На билете кроме названия катера есть только время. Что ещё Луми добавил от себя?') : ''}
        ${checked ? `<p>Одна догадка случайно совпала. В чём Луми точно ошибся?</p>
          ${row(['В номере причала', 'В цене'], choice, 'wrong')}
          ${choice < 0 ? '' : explain(choice === 0
            ? 'Луми уверенно назвал выдуманный причал. Такой правдоподобный вымысел называют <b>галлюцинацией</b>. Цена совпала, хотя в билете её тоже не было.'
            : 'На табло и в ответе одна цена — 80 монет. Сравни причалы.', choice === 0)}` : ''}`
    }, id => {
      if (id.startsWith('tag')) {
        d.tags = marked() ^ (1 << Number(id.at(-1)))
        d.checked = false
        delete d.wrong
      } else if (id === 'verify') d.checked = true
      else {
        d.wrong = Number(id.at(-1))
        if (d.checked && marked() === 6 && d.wrong === 0) finish()
      }
    })
  }

  function windowCase(ctx) {
    const { d, finish } = ctx
    const departures = [17 * 60 + 30, 18 * 60 + 30]
    const time = minutes => Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
    const notes = ['Могу ехать только после 18:00.', 'Путь занимает 20 минут.', 'Рейсы в 17:30 и в 18:30.']
    const omitted = () => index(d.removed, 8, 0)
    const visible = () => [0, 1, 2].filter(i => !(omitted() & (1 << i))).slice(-2)
    const chosen = active => active.includes(2) ? departures.find(t => !active.includes(0) || t > 18 * 60) : null
    const repaired = () => chosen(visible()) === departures[1]
    trial(ctx, () => {
      const active = visible()
      const ok = repaired()
      const answer = chosen(active)
      const cause = index(d.cause, 2)
      return `<p>Луми выбрал катер в <b>17:30</b>. В окно вместе с вопросом входят только две последние подсказки. Убери лишнюю и повтори выбор.</p>
        <div class="board">
          <div class="rs-stream">${notes.map((text, i) => {
            const removed = omitted() & (1 << i)
            const state = removed ? 'Убрано' : active.includes(i) ? 'В окне' : 'За окном'
            return `<button data-do="keep${i}" aria-pressed="${!removed}" class="rs-line ${active.includes(i) ? 'rs-in' : ''}">
              <span>${state}</span><b>${text}</b><em>${removed ? 'Вернуть' : 'Убрать'}</em></button>`
          }).join('')}</div>
          <b>Вопрос · Какой из подходящих рейсов самый ранний?</b>
          ${actions(button('run', 'Выбрать рейс', 'primary'))}
          ${d.ran ? note('Новый ответ', answer ? 'Рейс в ' + time(answer) : 'Нужно расписание') : ''}
        </div>
        ${d.ran && !ok ? explain(!answer ? 'Чтобы выбрать рейс, нужно видеть время отправления. Верни расписание.' : 'Луми видит расписание, но упустил условие «после 18:00». Проверь, какие строки попали в окно.') : ''}
        ${d.ran && ok ? `<p>Почему сначала Луми выбрал 17:30?</p>
          ${row(['Не прибавил 20 минут', 'Не увидел ограничение'], cause, 'cause')}
          ${cause < 0 ? '' : explain(cause === 1
            ? 'Условие было в переписке, но осталось за границей <b>окна контекста</b>. Вернув его, мы исключили рейс в 17:30. В настоящем приложении важно проверить, какие сообщения дошли до модели.'
            : 'Нас интересует отправление. Время в пути пригодилось бы для расчёта прибытия.', cause === 1)}` : ''}`
    }, id => {
      if (id.startsWith('keep')) {
        d.removed = omitted() ^ (1 << Number(id.at(-1)))
        d.ran = false
        delete d.cause
      } else if (id === 'run') d.ran = true
      else {
        d.cause = Number(id.at(-1))
        if (d.ran && repaired() && d.cause === 1) finish()
      }
    })
  }

  function rendezvous(ctx) {
    const { d, finish } = ctx
    trial(ctx, () => {
      const plan = index(d.plan, 3)
      const ok = d.time && d.place && plan === 2
      const why = !d.time ? 'В семь утра или вечера? Уточни у пассажира, что он имел в виду.'
        : !d.place ? 'В объявлении и письме разные места. Запроси последнее решение порта.'
        : plan === 0 ? 'Пассажир сказал «вечером». Утреннее время не подойдёт.'
        : plan === 1 ? 'Последняя сводка порта заменила прежние указания. Проверь место.'
        : 'Просьба была <b>двусмысленной</b>, её уточнил пассажир. Между источниками было <b>противоречие</b>, его разрешила новая сводка порта.'
      return `<p>Пассажир просит встретить его «в семь» в месте сбора. Луми предлагает прийти к саду в 07:00. Собери две улики и уточни план.</p>
        <div class="board">
          <div class="rs-pair">
            <div>${note('Сообщение пассажира', 'Буду в семь.')}
              ${button('ask', 'Уточнить время', 'secondary')}
              ${d.time ? '<p>«Вечером, после ужина».</p>' : ''}</div>
            <div>${note('Сегодняшние указания', 'Письмо · у сада<br>Объявление · у башни')}
              ${button('log', 'Открыть сводку порта', 'secondary')}
              ${d.place ? '<p>«Всем собираться у башни. Прежние указания отменены».</p>' : ''}</div>
          </div>
        </div>
        <p>Когда и где встретить пассажира?</p>
        ${row(['07:00 у сада', '19:00 у сада', '19:00 у башни'], plan, 'plan')}
        ${plan >= 0 ? explain(why, ok) : ''}`
    }, id => {
      if (id === 'ask' || id === 'log') {
        d[id === 'ask' ? 'time' : 'place'] = true
        delete d.plan
      } else {
        d.plan = Number(id.at(-1))
        if (d.time && d.place && d.plan === 2) finish()
      }
    })
  }

  function boats(ctx) {
    const { d, finish, award } = ctx
    const demand = () => d.demand === 1 ? 1 : 0
    const count = () => demand() ? 12 : 13
    const fleet = () => [2, 3, 4, 5].includes(d.boats) ? d.boats : 3
    const needed = () => Math.ceil(count() / 4)
    trial(ctx, () => {
      const n = fleet()
      const people = count()
      const waiting = Math.max(people - 4 * n, 0)
      const extra = Math.max(4 * n - people, 0)
      const ok = n === needed()
      const reason = waiting ? 'Мест не хватает. Посмотри, сколько людей осталось на берегу.'
        : !ok ? 'Все поместились. Попробуй убрать пустую лодку и проверить ещё раз.'
        : demand() ? '12 делится на 4 без остатка. Трёх лодок хватит для всех.'
        : 'В трёх лодках 12 мест. Луми верно посчитал полные лодки, но пропустил пассажира в своём выводе. Это <b>ошибка рассуждения</b>.'
      return `<p>По расчётам Луми, три лодки по четыре места увезут 13 человек. Проверь его вывод. Сколько лодок нужно, чтобы все уехали за один раз и ни одна лодка не пустовала?</p>
        <div class="board">
          ${row(['13 пассажиров', '12 пассажиров'], demand(), 'demand')}
          <div class="rs-boats" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
            `<div>${[0, 1, 2, 3].map(j => `<i class="${4 * i + j < people ? 'rs-full' : ''}"></i>`).join('')}</div>`).join('')}</div>
          <p aria-live="polite">В лодках ${Math.min(people, 4 * n)} из ${people} · ${waiting ? 'На берегу ' + waiting : 'Свободных мест ' + extra}</p>
          <div class="choices" role="group" aria-label="Число лодок">${[2, 3, 4, 5].map(i =>
            button('boat' + i, i + (i === 5 ? ' лодок' : ' лодки'), 'choice', n === i)).join('')}</div>
          ${actions(button('check', 'Проверить посадку', 'primary'))}
        </div>
        ${d.checked ? explain(reason + (ok && demand() && !d.solved13 ? ' Теперь проверь 13 пассажиров.' : ''), ok) : ''}
        <p class="small">${d.solved12 && d.solved13 ? 'Обе группы на борту. Один пассажир изменил ответ.' : 'Основная задача · перевези 13 человек. Дополнительная · найди минимум и для 12.'}</p>`
    }, id => {
      d.checked = id === 'check'
      if (id.startsWith('boat')) d.boats = Number(id.at(-1))
      if (id.startsWith('demand')) d.demand = Number(id.at(-1))
      if (d.checked && fleet() === needed()) {
        d['solved' + count()] = true
        if (!demand()) finish()
        if (d.solved12 && d.solved13) award('errors')
      }
    })
  }

  const tower = ['Билеты продают в порту.', 'Башня обычно открыта до 18:00.', 'В субботу — до 20:00.']
  const shelf = [
    ['Башня', 'Май', 'В мае башня закрывается каждый день в 17:00.'],
    ['Башня', 'Июнь', tower.join(' ')],
    ['Кафе', 'Июнь', 'Кафе у башни закрывается в 18:00, в том числе в субботу.']
  ]

  function books(ctx) {
    const { d, finish } = ctx
    trial(ctx, () => {
      const doc = index(d.doc, shelf.length)
      const hour = index(d.hour, 3)
      const ok = doc === 1 && hour === 2
      const reason = doc === 0 ? 'Майская страница устарела. Найди расписание, которое действует в июне.'
        : doc === 2 ? 'Кафе и башня находятся рядом, но у них могут быть разные часы работы.'
        : !ok ? 'Для субботы в июньской памятке есть отдельная строка.'
        : 'В субботу башня открыта до 20:00. Ты сверил место, месяц и исключение. Можно передать модели свежую страницу, даже если при обучении она видела только старую.'
      return `<p>Сегодня суббота, 8 июня. До скольких открыта башня? Выбери страницу для Луми и ответь по ней.</p>
        <div class="board">
          <div class="rs-books" role="group" aria-label="Библиотека порта">
            ${shelf.map(([name, month], i) => button('doc' + i,
              `${icon('book', 22)}<b>${name}</b><span>${month}</span>`, 'rs-book', doc === i)).join('')}
          </div>
          ${doc < 0 ? '<p class="small">Можно открыть любую из трёх памяток.</p>'
            : note('Памятка · ' + shelf[doc][0] + ' · ' + shelf[doc][1], shelf[doc][2])}
        </div>
        ${doc < 0 ? '' : row(['До 17:00', 'До 18:00', 'До 20:00'], hour, 'hour')}
        ${hour < 0 ? '' : explain(reason, ok)}`
    }, id => {
      if (id.startsWith('doc')) {
        d.doc = Number(id.at(-1))
        delete d.hour
      } else {
        d.hour = Number(id.at(-1))
        if (d.doc === 1 && d.hour === 2) finish()
      }
    })
  }

  function splitPage(ctx) {
    const { d, finish } = ctx
    const cuts = () => index(d.cuts, 4, 2)
    function selected() {
      const parts = [[]]
      tower.forEach((sentence, i) => {
        if (i > 0 && (cuts() & (1 << (i - 1)))) parts.push([])
        parts.at(-1).push(sentence)
      })
      return parts.find(part => part.some(s => s.toLowerCase().includes('башня')))
    }
    const enough = () => selected().slice(0, 2).includes(tower[2])
    trial(ctx, () => {
      const chunk = selected()
      const seen = chunk.slice(0, 2)
      const ok = enough()
      const reason = ok ? 'Условие и исключение рядом. Теперь Луми может ответить про 20:00. Перед поиском длинные документы делят на <b>отрывки</b>. Важно сохранить связанные мысли вместе.'
        : chunk.length > 2 ? 'Строка о субботе не поместилась. Отдели ненужную строку про билеты.'
        : 'Поиск нашёл расписание, но суббота осталась в другом отрывке. Проверь место разреза.'
      return `<p>Приготовь ответ про субботу. Поиск берёт отрывок со словом <b>«башня»</b>. Луми видит лишь первые две строки этого отрывка.</p>
        <div class="board">
          <div class="rs-paper">${tower.map((sentence, i) => {
            const cutting = Boolean(cuts() & (1 << i))
            const visible = seen.includes(sentence)
            return `<div class="rs-strip ${visible ? 'rs-in' : ''}">
              <span>${sentence}</span><b>${visible ? 'Видно' : chunk.includes(sentence) ? 'Не вошло' : 'Отдельно'}</b></div>
              ${i < 2 ? `<button data-do="cut${i}" class="rs-cut ${cutting ? 'rs-gap' : ''}" aria-label="${cutting ? 'Соединить' : 'Разрезать'} после строки ${i + 1}">
                <span>${cutting ? 'Соединить' : 'Разрезать'}</span></button>` : ''}`
          }).join('')}</div>
          ${actions(button('send', 'Передать отрывок', 'primary'))}
        </div>
        ${d.sent ? explain(reason, ok) : '<p class="small">Меняй разрезы, пока обе строки с часами работы не будут видны.</p>'}`
    }, id => {
      d.sent = id === 'send'
      if (id.startsWith('cut')) d.cuts = cuts() ^ (1 << Number(id.at(-1)))
      if (d.sent && enough()) finish()
    })
  }

  // The three axes (belongings, storage, onboard travel) are hand-labelled.
  // Both similarity scores and the ranking are computed from the query and passages.
  const documents = [
    { code: 'К-3', month: 'Май', location: 'у фонтана' },
    { code: 'К-3', month: 'Июнь', location: 'у маяка' },
    { code: 'К-7', month: 'Июнь', location: 'у кассы' },
    { code: 'К-7', month: 'Июнь', location: null }
  ].map((doc, id) => ({
    ...doc, id,
    text: doc.code + (doc.location ? ' · Хранение багажа ' + doc.location : ' · Рюкзак берут в салон'),
    vector: doc.location ? [1, 1, 0] : [1, 0, 1]
  }))
  const question = code => 'оставить рюкзак ' + code
  const words = text => text.toLowerCase().match(/[а-яё0-9]+(?:-[а-яё0-9]+)*/g)
  const queryVector = [1, 1, 0]
  function similarity(a, b) {
    const dot = a.reduce((sum, value, i) => sum + value * b[i], 0)
    return dot / (Math.hypot(...a) * Math.hypot(...b))
  }
  function search(code, weight, includeOld = false) {
    const terms = words(question(code))
    return documents.filter(doc => includeOld || doc.month === 'Июнь').map(doc => {
      const tokens = words(doc.text)
      const hits = terms.filter(term => tokens.includes(term))
      const lexical = hits.length / terms.length
      const meaning = similarity(queryVector, doc.vector)
      const score = (1 - weight) * lexical + weight * meaning
      return { ...doc, hits, lexical, meaning, score }
    }).sort((a, b) => b.score - a.score || a.id - b.id)
  }
  const vectorText = v => '[' + v.join(', ') + ']'
  const scores = (results, mode = 2) => `<ol class="rs-rank">${results.map(doc => {
    const value = Math.round(doc.score * 100)
    const passage = mode === 0 ? doc.text.split(' ').map(word =>
      doc.hits.includes(word.toLowerCase()) ? `<mark>${safe(word)}</mark>` : safe(word)).join(' ') : safe(doc.text)
    const detail = mode === 0 ? `Совпадений · ${doc.hits.length} из 3`
      : mode === 1 ? 'Вектор · ' + vectorText(doc.vector)
      : `Слова · ${Math.round(doc.lexical * 100)}. Смысл · ${Math.round(doc.meaning * 100)}.`
    return `<li>
      <span>${passage}<small>${detail}</small></span>
      <span class="meter"><i style="width:${value}%"></i></span>
      <b>${value}</b>
    </li>`
  }).join('')}</ol>`

  function findBags(ctx) {
    const { d, finish } = ctx
    const mode = () => index(d.mode, 3, 0)
    const results = () => search('К-7', [0, 1, 0.5][mode()])
    const right = rows => rows[0].code === 'К-7' && rows[0].location && rows[0].score > rows[1].score
    trial(ctx, () => {
      const rows = results()
      const ok = right(rows)
      const why = [
        'Наверху два точных совпадения — «рюкзак» и «К-7». Но речь о салоне. Как ещё можно назвать место для вещей?',
        'Обе строки про хранение набрали по 100. Векторы передали тему, но не различили номера рейсов.',
        'Первой стала строка про К-7 и хранение. Такой поиск называют <b>гибридным</b>. Код важен для поиска по словам, а близкие по смыслу слова помогают понять тему.'
      ][mode()]
      return `<p>Пассажиру рейса К-7 нужна камера хранения. Подбери способ поиска так, чтобы одна подходящая строка вышла вперёд.</p>
        <div class="board">
          <b>Запрос · «${question('К-7')}»</b>
          ${row(['По словам', 'По смыслу', 'Оба способа'], mode(), 'mode')}
          ${scores(rows, mode())}
          <p class="small">${[
            'Считаем долю совпавших слов запроса. Код рейса считаем одним словом.',
            `Вектор запроса ${vectorText(queryVector)}. Три числа означают вещи, хранение, поездку в салоне. Единица означает, что тема есть.`,
            'Берём среднее двух оценок для каждой строки. Числа на экране округлены.'
          ][mode()]} Баллы от 0 до 100.</p>
          ${actions(button('take', 'Взять первую строку', 'primary'))}
        </div>
        ${d.taken ? explain(why, ok) : '<p class="small">Посмотри, что изменится в первых двух строках при смене способа.</p>'}`
    }, id => {
      d.taken = id === 'take'
      if (id.startsWith('mode')) d.mode = Number(id.at(-1))
      if (d.taken && right(results())) finish()
    })
  }

  function evidence(ctx) {
    const { d, finish, award } = ctx
    const code = () => d.route === 1 ? 'К-9' : 'К-3'
    const sources = () => search(code(), 0.5, true).slice(0, 3)
    const supports = doc => doc.code === code() && doc.month === 'Июнь' && doc.location
    function verdict() {
      const doc = sources().find(item => item.id === d.source)
      if (d.source === -1) {
        if (documents.some(supports)) return [false, 'В библиотеке есть действующее правило для этого рейса. Найди его по коду и месяцу.']
        return [true, 'Код К-9 в правилах не встречается. Стоит уточнить место у сотрудников порта. Похожая строка про другой рейс могла увести пассажира не туда.']
      }
      if (!doc || doc.code !== code()) return [false, 'Цитата про другой рейс. Проверь номер. Если данных не хватает, оставь вопрос открытым.']
      if (doc.month !== 'Июнь') return [false, 'В мае место было другим. Сравни памятки за май и июнь для одного рейса.']
      return [true, 'Июньская строка подтверждает ответ. Такая опора на источник называется <b>grounding</b>. Когда система находит отрывки и передаёт их модели вместе с вопросом для составления ответа, это <b>RAG</b>.']
    }
    trial(ctx, () => {
      const found = sources()
      const doc = found.find(item => item.id === d.source)
      const ready = d.searched && (doc || d.source === -1)
      const [ok, why] = verdict()
      return `<p>У порта поменялись правила. Где оставить рюкзак перед рейсом <b>${code()}</b> в июне? Найди источник, собери и проверь ответ.</p>
        <div class="board">
          ${row(['Рейс К-3', 'Испытание · К-9'], Number(code() === 'К-9'), 'route')}
          ${!d.searched ? actions(button('search', 'Найти памятки', 'primary')) : `
            <b>Три ближайшие строки · выбери цитату</b>
            <div class="rs-papers">
              ${found.map(item => button('cite' + item.id, `<b>${item.month}</b><span>${item.text}</span>`, 'choice', item.id === d.source)).join('')}
              ${button('none', 'Подходящей строки нет', 'choice', d.source === -1)}
            </div>`}
          ${ready ? `${note('Черновик Луми', doc ? `Перед рейсом ${code()} оставь рюкзак ${doc.location}.` : `О хранении вещей для ${code()} данных не хватает.`)}
            ${actions(button('check', 'Проверить ответ и цитату', 'primary'))}` : ''}
        </div>
        ${ready && d.checked ? explain(why, ok) : ''}
        ${d.known && !d.unknown ? '<p class="small">Дополнительное испытание · проверь, можно ли дать такой же ответ для К-9.</p>' : ''}`
    }, id => {
      d.checked = id === 'check'
      if (id.startsWith('route')) {
        d.route = Number(id.at(-1))
        d.searched = false
        delete d.source
      } else if (id === 'search') d.searched = true
      else if (id === 'none') d.source = -1
      else if (id.startsWith('cite')) d.source = Number(id.at(-1))
      else if (d.checked && d.searched && verdict()[0]) {
        if (code() === 'К-3') {
          d.known = true
          finish()
        } else d.unknown = true
        if (d.known && d.unknown) award('library')
      }
    })
  }

  // Deeper labs have their own saved state and never award a main-route skill.
  const lab = build => ({ root, d, save }) => runExperiment(root, d, save, build)

  labsByWorld.errors = {
    inside: lab(({ start, add, finish, slider }) => {
      const board = start('Поможет ли порог уверенности?', 'Пусть Луми отвечает только при оценке не ниже порога. Подними его. Все ли ошибки исчезнут?')
      const threshold = slider(board, 'threshold', 'Порог из 100', 0, 100, 70)
      const examples = [
        [97, 'Причал 6', 'Причал 2'], [90, 'Рейс К-3', 'Рейс К-3'],
        [78, 'Место 8', 'Место 8'], [64, 'Вход Б', 'Вход А'], [50, 'Зал 4', 'Зал 4']
      ]
      const table = add(board, 'div', '', 'rs-trace')
      const stats = add(board, 'p')
      const result = finish('Оценки и ответы условны. Балл не указывает вероятность правды. Важные факты проверяют отдельно.',
        'https://arxiv.org/abs/2509.04664', 'Исследование о галлюцинациях')
      return () => {
        const min = threshold()
        let errors = 0, replies = 0
        table.innerHTML = '<div><b>Балл</b><b>Ответ</b><b>Билет</b></div>' + examples.map(([grade, guess, fact]) => {
          const shown = grade >= min
          const wrong = shown && guess !== fact
          if (shown) replies++
          if (wrong) errors++
          return `<div class="${wrong ? 'rs-miss' : ''}"><span>${grade}</span><span>${shown ? guess : 'Пропуск'}</span><span>${fact}${wrong ? ' ×' : ''}</span></div>`
        }).join('')
        stats.textContent = `Ответов ${replies} из 5 · ошибок ${errors}`
        result.textContent = !replies ? 'При таком пороге Луми молчит даже там, где мог ответить правильно.'
          : 'Ошибка с причалом проходит даже при пороге 97. Высокая уверенность может сопровождать и вымысел. Проверь, что случится при 98.'
      }
    }),
    practice: lab(({ start, add, finish, choices }) => {
      const board = start('Где потерялся срок?', 'Мастерская выдаёт дрель на 10 дней. Луми ответил «на 5». Сравни три запуска помощника и проверь, что исправит каждый.')
      const issue = choices(board, 'issue', 'Запись о работе помощника', ['Запуск А', 'Запуск Б', 'Запуск В'])
      const trace = add(board, 'div', '', 'rs-trace')
      add(board, 'b', 'Что изменим?')
      const fix = choices(board, 'fix', 'Исправление', ['Новый поиск', 'Вернуть строку в запрос', 'Сверить черновик с правилом'], -1)
      const result = finish('Все запуски учебные. По одному неверному ответу трудно узнать причину. Проверь отдельно результат поиска, текст запроса и готовый ответ.')
      return () => {
        const before = ['—', '10 дней', '10 дней'][issue()]
        const sent = issue() === 2 ? '10 дней' : '—'
        const match = issue() === fix()
        const repaired = match && issue() === 0 ? '10 дней' : before
        const delivered = match ? '10 дней' : sent
        trace.innerHTML = `<div><b>Этап</b><b>Было</b><b>Стало</b></div>
          <div><span>Поиск</span><span>${before}</span><span>${repaired}</span></div>
          <div><span>В запросе</span><span>${sent}</span><span>${delivered}</span></div>
          <div><span>Ответ</span><span>5 дней</span><span>${match ? 10 : 5} дней</span></div>`
        result.textContent = fix() < 0 ? 'Начни с первого этапа, где исчезло число 10. Прочерк означает, что правило не передали.'
          : (match ? 'Исправлено. ' : 'Срок всё ещё неверен. ') + [
            'Поиск сначала не нашёл правило. Проверь, есть ли у помощника нужная памятка.',
            'Поиск сработал. Строку потеряли, когда собирали запрос к модели.',
            'Правило дошло до модели. Последнюю проверку числа нужно провести перед показом ответа.'
          ][issue()]
      }
    })
  }

  labsByWorld.library = {
    inside: lab(({ start, add, finish, slider }) => {
      const board = start('Сколько веса дать смыслу?', 'Запрос «оставить рюкзак К-7». Сдвинь ползунок от поиска по словам до поиска только по смыслу. Где первым окажется нужное место?')
      const weight = slider(board, 'semantic', 'Вес смысла в процентах', 0, 100, 50)
      board.querySelector('input').step = 5
      const graph = add(board, 'div')
      const formula = add(board, 'p')
      const result = finish('Учебные векторы заданы вручную. В поисковых моделях числовое представление текста (эмбеддинг) строит обученная сеть. Близость направлений можно измерить косинусом угла.',
        'https://arxiv.org/abs/1908.10084', 'Статья о поиске по векторам')
      return () => {
        const percent = weight()
        const ranked = search('К-7', percent / 100)
        graph.innerHTML = scores(ranked)
        const best = ranked[0]
        const tie = Math.abs(best.score - ranked[1].score) < 1e-8
        formula.textContent = `Слова дают ${100 - percent} % оценки, смысл — ${percent} %. Баллы округлены.`
        result.textContent = tie ? 'Две строки делят первое место. Попробуй немного изменить вес.'
          : best.id === 2 ? 'Сработали оба признака. У нужного отрывка совпал код К-7 и совпала тема хранения.'
          : 'Точные слова привели к правилу про салон. Увеличь вклад смысла, чтобы учесть связь между «оставить рюкзак» и «хранение багажа».'
      }
    }),
    practice: lab(({ start, add, finish, choices }) => {
      const board = start('Кому доступна памятка?', 'Где в июне получить ключ от мастерской? Сравни ответы для двух читателей. Затем убери свежую редакцию.')
      const role = choices(board, 'role', 'Кто спрашивает', ['Гость', 'Сотрудник'])
      const available = choices(board, 'available', 'Состав библиотеки', ['Все редакции', 'Только архив'])
      const visible = add(board, 'div', '', 'rs-stream')
      const result = finish('Учебная проверка доступа. В рабочей системе служба поиска должна учитывать разрешения читателя до передачи отрывков модели. Даже доступное правило нужно проверить по дате.')
      return () => {
        const pages = [
          { month: 'Май', staff: true, text: 'Выдача ключей у вахтёра.' },
          { month: 'Июнь', staff: true, text: 'Выдача ключей в кабинете 2.' },
          { month: 'Общая памятка', staff: false, text: 'Верните ключи до закрытия.' }
        ]
        const found = pages.filter(p => (!p.staff || role()) && (!available() || p.month !== 'Июнь'))
        visible.innerHTML = found.map(p => note(p.month, p.text)).join('')
        const current = found.find(p => p.month === 'Июнь')
        result.textContent = current ? current.text + ' Это подтверждает июньская памятка.'
          : role() ? 'Сотруднику доступен только майский адрес. Уточни место выдачи на июнь.'
          : 'Гость видит только правило возврата. ' + (available()
            ? 'Даже сотруднику теперь не хватит свежих сведений.'
            : 'Новую инструкцию о выдаче видят только сотрудники.')
      }
    })
  }
})()
