'use strict'

;(() => {
  scenes.senses = [
    ['Когда нужен черновик?', 'Ответы и число токенов заданы для игры. Время перевозки вычисляет браузер.',
      ['Хватает ли Луми сведений в самом вопросе? Нужно ли считать в несколько шагов?', 'На слово отвечай сразу, перевозку считай с черновиком, а время катера спроси у расписания.'], drafts],
    ['Что видно на фото?', 'Браузер усредняет цвет внутри клеток и сравнивает номер со всеми цифрами.',
      ['Сколько клеток приходится на номер? Поместится ли вся сетка?', 'Покажи только борт и раздели его на 8 × 8 клеток.'], pixels],
    ['Что сказал капитан?', 'Записи придуманы. Луми выбирает из слов, которые совпали с услышанной частью.',
      ['Какие слова подходят к услышанному? Поможет ли список убрать лишние?', 'Время сверь со списком рейсов. Вопрос капитану прибереги для имени.'], hearing],
    ['Кому поручить работу?', 'Модели, цены и ошибки условные. Настоящие быстро меняются.',
      ['Какой работе хватит простого ответа, какой нужны шаги, а какой зрение?', 'Отзывы отдай быстрой, перевозку рассуждающей, фото зрячей.'], fleet]
  ]

  // Keep only selections in saved progress. Outcomes are derived anew from them.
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
  const tabs = (label, names, at, solved) => `<div class="choices" role="group" aria-label="${label}">${names.map((name, i) => button('case' + i, (solved(i) ? icon('check', 16) : '') + name, 'choice', at === i)).join('')}</div>`
  const steps = list => list.length ? `<ol class="a-log">${list.map(text => `<li>${text}</li>`).join('')}</ol>` : ''
  const clock = minutes => Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')

  // Thirteen people, one boat with four seats, ten minutes each way.
  const trips = Math.ceil(13 / 4)
  const crossings = 2 * trips - 1
  const arrival = clock(600 + 10 * crossings)
  // Every question has three outcomes: answer at once, write a draft, ask the timetable.
  const questions = [
    ['Слово', 'Как по-английски «маяк»?', 0, [
      { tokens: 2, answer: 'Lighthouse.', why: 'Верно с первого раза. Черновик здесь ничего бы не добавил.' },
      { tokens: 60, log: ['Маяк светит кораблям', 'Свет — light, дом — house', 'Вместе lighthouse'], answer: 'Lighthouse.', why: 'Ответ тот же, а токенов ушло в тридцать раз больше. Простому вопросу черновик не нужен.' },
      { tokens: 20, log: ['Служба → слова «маяк» в расписании нет'], answer: 'Не знаю.', why: 'В расписании есть рейсы, а не переводы. Это слово Луми знает и сам.' }]],
    ['Перевозка', 'Катер берёт 4 пассажиров и идёт до острова 10 минут. Нужно перевезти 13 человек, начинаем в 10:00. Когда приедут последние?', 1, [
      { tokens: 5, answer: `В ${clock(600 + 10 * trips)}.`, why: 'Луми умножил четыре рейса на 10 минут. Он забыл, что катер возвращается за следующими.' },
      { tokens: 90, log: [`13 пассажиров по 4 человека — это ${trips} рейса`, `Назад катер идёт ${trips - 1} раза`, `${trips} + ${trips - 1} = ${crossings} переходов по 10 минут`, `10:00 и ещё ${10 * crossings} минут`], answer: `В ${arrival}.`, why: 'Верно. Каждый шаг стал подсказкой для следующего, и обратный путь не потерялся.' },
      { tokens: 20, log: ['Служба → такой перевозки в расписании нет'], answer: 'Не знаю.', why: 'Служба знает только обычные рейсы. Здесь все числа уже есть в вопросе.' }]],
    ['Ближайший катер', 'Через сколько минут отходит ближайший катер?', 2, [
      { tokens: 5, answer: 'Через 15 минут.', why: 'Луми назвал привычное число. Он не знает ни который час, ни когда катер.' },
      { tokens: 80, log: ['Катера часто ходят раз в полчаса', 'Значит, в среднем ждать 15 минут'], answer: 'Через 15 минут.', why: 'Рассуждение длинное, но новых сведений в нём нет. Вышла та же догадка.' },
      { tokens: 30, log: ['Служба → сейчас 13:50, катер в 14:10'], answer: 'Через 20 минут.', why: 'Верно. Не хватало факта, и его дала служба.' }]]
  ]
  function drafts(ctx) {
    const { d, finish } = ctx
    const at = () => index(d.at, questions.length, 0)
    const picks = () => questions.map((_, i) => index(d.picks?.[i], 3))
    const solved = i => picks()[i] === questions[i][2]
    const all = () => questions.every((_, i) => solved(i))
    trial(ctx, () => {
      const [, text, , outcomes] = questions[at()]
      const pick = picks()[at()]
      const result = outcomes[pick]
      const reason = index(d.reason, 2)
      return `<p>У Луми три способа ответить. Подбери для каждого вопроса тот, который даст верный ответ и не потратит лишнего.</p>
        <div class="board">
          ${tabs('Вопрос', questions.map(([name]) => name), at(), solved)}
          ${note('Вопрос', text)}
          ${row(['Ответить сразу', 'Сначала черновик', 'Спросить расписание'], pick, 'pick')}
          ${result ? steps(result.log || []) + note(`Ответ Луми · токенов ${result.tokens}`, result.answer) : ''}
        </div>
        ${result ? explain(result.why + (solved(at()) && !all() ? ' Разбери остальные вопросы.' : ''), solved(at())) : ''}
        ${all() ? `<p>Почему черновик помог с перевозкой, но не помог узнать про ближайший катер?</p>
          ${row(['Про катер вопрос длиннее', 'Черновик собирает известное, но не приносит новых фактов'], reason, 'reason')}
          ${reason < 0 ? '' : explain(reason === 1
            ? 'Модели, обученные сначала писать такой черновик, называют <b>рассуждающими</b>. Шаги помогают связать то, что уже есть в контексте. Время и расписание приходят только из источника.'
            : 'Про катер вопрос как раз короче. Сравни, были ли в самом вопросе нужные числа.', reason === 1)}` : ''}`
    }, id => {
      const n = Number(id.at(-1))
      if (id.startsWith('case')) d.at = n
      else if (id.startsWith('pick')) {
        d.picks = picks()
        d.picks[at()] = n
        delete d.reason
      } else {
        d.reason = n
        if (all() && n === 1) finish()
      }
    })
  }

  // A photo of 16 × 16 points. The number on the hull is three points wide and five points high.
  const digits = '111101101101111 010110010010111 111001111100111 111001111001111 101101111001001 111100111001111 111100111101111 111001001010010 111101111101111 111101111001111'.split(' ')
  const paint = { sky: [191, 227, 255], sun: [255, 203, 92], sail: [255, 255, 255], hull: [128, 58, 68], number: [255, 246, 214], sea: [58, 121, 200] }
  const number = { value: 9, x: 8, y: 9 }
  function point(x, y) {
    if (x >= number.x && x < number.x + 3 && y >= number.y && y < number.y + 5 && digits[number.value][3 * (y - number.y) + x - number.x] === '1') return 'number'
    if (y >= 8 && y <= 14 && x >= 1 + Math.floor((y - 7) / 3) && x <= 14 - Math.floor((y - 7) / 3)) return 'hull'
    if (y >= 12) return 'sea'
    if (y >= 1 && y <= 7 && x >= 7 && x <= 7 + y * .8) return 'sail'
    return x >= 1 && x <= 3 && y >= 1 && y <= 3 ? 'sun' : 'sky'
  }
  // What is left of a digit when every cell keeps only its average brightness.
  function trace(digit, size) {
    const cells = {}
    for (let i = 0; i < 15; i++) {
      const key = [Math.floor((number.x + i % 3) / size), Math.floor((number.y + Math.floor(i / 3)) / size)].join()
      cells[key] = (cells[key] || 0) + Number(digits[digit][i])
    }
    return Object.values(cells).map(sum => sum / size ** 2 >= .5).join()
  }
  const alike = size => digits.map((_, digit) => digit).filter(digit => trace(digit, size) === trace(number.value, size))
  const views = [['Всё фото', 0, 0, 16], ['Только борт', 6, 8, 8]]
  const grids = [4, 8, 16]
  const roomy = 64
  function pixels(ctx) {
    const { d, finish } = ctx
    const view = () => index(d.view, 2, 0)
    const grid = () => index(d.grid, 3, 1)
    const cells = () => grids[grid()] ** 2
    const fits = () => cells() <= roomy
    // A grid that does not fit is shrunk to the largest one that does.
    const side = () => Math.min(grids[grid()], Math.sqrt(roomy))
    const found = () => alike(views[view()][3] / side())
    const clear = () => found().length === 1
    function photo() {
      const [, left, top, width] = views[view()]
      const n = side()
      const step = width / n
      let rects = ''
      for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
        const sum = [0, 0, 0]
        for (let y = 0; y < step; y++) for (let x = 0; x < step; x++) paint[point(left + col * step + x, top + row * step + y)].forEach((v, i) => { sum[i] += v })
        rects += `<rect x="${col}" y="${row}" width="1.02" height="1.02" fill="rgb(${sum.map(v => Math.round(v / step ** 2)).join(' ')})"/>`
      }
      return `<svg class="see-photo" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${views[view()][0]}, как его видит Луми: ${n} на ${n} клеток">${rects}</svg>`
    }
    trial(ctx, () => {
      const digits = found()
      const why = index(d.why, 2)
      return `<p>На борту катера написан номер. Луми видит фото клетками, и поместится их не больше ${roomy}. Настрой снимок так, чтобы он прочитал номер.</p>
        <div class="board">
          ${photo()}
          ${group('Что показать', views.map(([name]) => name), view(), 'view')}
          ${group('На сколько клеток делить', grids.map(n => `${n} × ${n}`), grid(), 'grid')}
          <p class="small">${fits() ? `Клеток ${cells()}, помещается ${roomy}` : `Нужно ${cells()} клеток, а помещается ${roomy}. Снимок уменьшен до ${side()} × ${side()}`}</p>
          ${actions(button('read', 'Прочитать номер', 'primary'))}
          ${d.read ? note('Ответ Луми', `Номер ${digits[0]}`) : ''}
        </div>
        ${d.read && !clear() ? explain(`${fits() ? '' : 'Снимок уменьшили, и мелочь снова слилась. '}Пятно похоже на ${digits.slice(0, -1).join(', ')} и ${digits.at(-1)}. Луми назвал первую подходящую цифру.`) : ''}
        ${d.read && clear() ? `<p>Номер прочитан. Что изменилось для Луми?</p>
          ${row(['На тот же номер пришлось больше клеток', 'Он посмотрел внимательнее'], why, 'why')}
          ${why < 0 ? '' : explain(why === 0
            ? 'Каждую клетку модель превращает в вектор, почти как токен текста. Клеток ограниченное число, поэтому мелкую надпись лучше обрезать и показать крупно.'
            : 'Способ чтения остался прежним. Посмотри, какую часть сетки теперь занимает номер.', why === 0)}` : ''}`
    }, id => {
      const n = Number(id.at(-1))
      if (id === 'read') d.read = true
      else if (id.startsWith('why')) {
        d.why = n
        if (d.read && clear() && n === 0) finish()
      } else {
        d[id.startsWith('view') ? 'view' : 'grid'] = n
        d.read = false
        delete d.why
      }
    })
  }

  // The heard ending, the words it fits, the list at hand and the word that was really said.
  const tapes = [
    { name: 'Время', heard: '«Катер отходит в … ять»', fits: ['пять', 'девять'], list: ['девять', 'четырнадцать'], label: 'Рейсы на сегодня', said: 'девять', best: 1 },
    { name: 'Имя', heard: '«Вас встретит … лена»', fits: ['Алена', 'Елена'], list: ['Алена', 'Борис', 'Елена'], label: 'Экипаж', said: 'Елена', best: 2 }
  ]
  function hearing(ctx) {
    const { d, finish } = ctx
    const at = () => index(d.at, tapes.length, 0)
    const picks = () => tapes.map((_, i) => index(d.picks?.[i], 3))
    // The captain answers once, so the second question to him does not count.
    const solved = i => picks()[i] === tapes[i].best && !picks().every(pick => pick === 2)
    const all = () => tapes.every((_, i) => solved(i))
    const outcome = i => {
      const { fits, list, said } = tapes[i]
      const left = fits.filter(word => list.includes(word))
      const busy = picks()[1 - i] === 2
      return [
        `Луми записал «${fits[0]}», потому что это слово ему привычнее. Капитан сказал другое.`,
        left.length === 1 ? `Слова «${fits.find(word => !list.includes(word))}» в списке нет. Осталось «${left[0]}», и это верно.` : `В списке есть и «${left[0]}», и «${left[1]}». Список не помог выбрать.`,
        busy ? 'Капитан уже ответил на один вопрос и ушёл на мостик. Где вопрос был нужнее?'
          : i === 0 ? `Капитан ответил «${said}». Верно, но единственный вопрос потрачен, а время можно было узнать из списка.` : `Капитан уточнил, что встретит ${said}. По-другому это было не узнать.`
      ][picks()[i]]
    }
    // Bars of the recording. The wind covers the beginning of the last word.
    const wave = `<svg class="see-wave" viewBox="0 0 300 60" aria-hidden="true">${Array.from({ length: 50 }, (_, i) => {
      const wind = i > 29 && i < 38
      const h = wind ? 46 : 8 + 30 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .45))
      return `<rect x="${i * 6}" y="${30 - h / 2}" width="4" height="${h}" rx="2" class="${wind ? 'wind' : ''}"/>`
    }).join('')}</svg>`
    trial(ctx, () => {
      const tape = tapes[at()]
      const pick = picks()[at()]
      const why = index(d.why, 2)
      return `<p>Капитан записал два сообщения, но ветер заглушил начало слова. Разбери обе записи. Капитан занят и ответит только на один вопрос.</p>
        <div class="board">
          ${tabs('Запись', tapes.map(({ name }) => name), at(), solved)}
          ${wave}
          ${note('Слышно', tape.heard)}
          ${note(tape.label, tape.list.join(', '))}
          ${row(['Поверить расшифровке', 'Сверить со списком', 'Спросить капитана'], pick, 'pick')}
        </div>
        ${pick < 0 ? '' : explain(outcome(at()) + (solved(at()) && !all() ? ' Разбери другую запись.' : ''), solved(at()))}
        ${all() ? `<p>Почему Луми сразу записал слово, а не оставил пропуск?</p>
          ${row(['Он подобрал самое правдоподобное продолжение', 'Он расслышал его лучше тебя'], why, 'why')}
          ${why < 0 ? '' : explain(why === 0
            ? 'Модель слышит звук короткими отрезками и дополняет неясное место по смыслу. Поэтому гладкая расшифровка бывает выдуманной. Имена, числа и частицу «не» сверяй отдельно.'
            : 'Ветер заглушил начало слова для всех. В записи этих звуков просто нет.', why === 0)}` : ''}`
    }, id => {
      const n = Number(id.at(-1))
      if (id.startsWith('case')) d.at = n
      else if (id.startsWith('pick')) {
        d.picks = picks()
        d.picks[at()] = n
        delete d.why
      } else {
        d.why = n
        if (all() && n === 0) finish()
      }
    })
  }

  const models = [['Быстрая', 1], ['Рассуждающая', 10], ['Зрячая', 3]]
  const works = [
    { name: 'Разложить 30 отзывов на «хвалят» и «ругают»', count: 30, needs: -1 },
    { name: 'Составить перевозку с пятью условиями', count: 1, needs: 1, fail: 'Без черновика модель потеряла два условия из пяти.' },
    { name: 'Прочитать цены с двух фото меню', count: 2, needs: 2, fail: 'Эта модель принимает только текст. Фото она не увидела.' }
  ]
  const budget = 50
  function fleet(ctx) {
    const { d, finish, award } = ctx
    const picks = () => works.map((_, i) => index(d.picks?.[i], models.length, 0))
    const price = i => models[picks()[i]][1] * works[i].count
    const total = () => works.reduce((sum, _, i) => sum + price(i), 0)
    const done = i => works[i].needs < 0 || works[i].needs === picks()[i]
    const good = () => works.every((_, i) => done(i)) && total() <= budget
    trial(ctx, () => {
      const failed = works.findIndex((_, i) => !done(i))
      const boss = index(d.boss, 2)
      return `<p>Порту нужно сделать три работы и уложиться в ${budget} монет. Выбери модель для каждой. В этой игре картинки видит только зрячая.</p>
        <div class="board">
          <p class="small">Цена одного запроса · ${models.map(([name, cost]) => `${name.toLowerCase()} ${cost}`).join(', ')}</p>
          ${works.map(({ name }, i) => group(name, models.map(([title]) => title), picks()[i], 'job' + i)).join('')}
          ${actions(button('run', 'Запустить', 'primary'))}
          ${d.ran ? `<div class="rs-trace ask-cases"><div><b>Работа</b><b>Итог</b><b>Монет</b></div>${works.map(({ name }, i) =>
            `<div class="${done(i) ? '' : 'rs-miss'}"><span>${name}</span><span>${done(i) ? 'Сделано' : 'Ошибка'}</span><span>${price(i)}</span></div>`).join('')}
            <div class="${total() > budget ? 'rs-miss' : ''}"><b>Всего</b><span>${total() > budget ? 'Дороже бюджета' : 'В бюджете'}</span><b>${total()}</b></div></div>` : ''}
        </div>
        ${d.ran && !good() ? explain(failed >= 0 ? works[failed].fail : `Всё сделано, но вышло ${total()} монет вместо ${budget}. Какой работе сильная модель не нужна?`) : ''}
        ${d.ran && good() ? `<p>Начальник говорит «Рассуждающая модель умнее. Отдадим ей и отзывы». Что ответишь?</p>
          ${row([`Выйдет ${models[1][1] * works[0].count} монет вместо ${works[0].count}, а разложит она так же`, 'Конечно, сильная модель всегда выгоднее'], boss, 'boss')}
          ${boss < 0 ? '' : explain(boss === 0
            ? 'Сильную модель берут там, где простая ошибается. Проверь быструю на нескольких своих примерах и меняй её только при ошибках.'
            : 'Посчитай цену. Отзывов тридцать, и быстрая модель с ними уже справилась.', boss === 0)}` : ''}`
    }, id => {
      const n = Number(id.at(-1))
      if (id.startsWith('job')) {
        d.picks = picks()
        d.picks[Number(id[3])] = n
        d.ran = false
        delete d.boss
      } else if (id === 'run') {
        if (!d.ran) d.runs = index(d.runs, 100, 0) + 1
        d.ran = true
        if (good() && d.runs === 1) award('senses')
      } else {
        d.boss = n
        if (d.ran && good() && n === 0) finish()
      }
    })
  }

  // Deeper labs have their own saved state and never award a main-route skill.
  const lab = build => ({ root, d, save }) => runExperiment(root, d, save, build)

  // Two photos of the harbour and what Lumi wrote about them.
  const harbours = [
    { boats: [1, 0, 1, 1, 0], time: [10, 10], pier: 4, tower: 'справа', told: [5, 4, '1:50', 4, 'справа'] },
    { boats: [0, 1, 0, 0, 1, 0, 0], time: [3, 0], pier: 7, tower: 'слева', told: [6, 2, '3:00', 1, 'справа'] }
  ]
  const facts = scene => [scene.boats.length, scene.boats.filter(Boolean).length, scene.time[0] + ':' + String(scene.time[1]).padStart(2, '0'), scene.pier, scene.tower]
  const phrases = [n => `Лодок на фото ${n}`, n => `С флагом ${n}`, t => `Часы показывают ${t}`, n => `На табличке «Причал ${n}»`, side => `Маяк стоит ${side}`]
  function harbour(scene) {
    const [boats, flags, time, pier, tower] = facts(scene)
    const hand = (turn, length, width) => `<path d="M0 0V-${length}" stroke="#33406f" stroke-width="${width}" stroke-linecap="round" transform="rotate(${turn})"/>`
    const step = 340 / scene.boats.length
    return `<svg viewBox="0 0 360 170" role="img" aria-label="Гавань. Лодок ${boats}, с флагом ${flags}. Часы показывают ${time}. На табличке «Причал ${pier}». Маяк ${tower}.">
      <rect width="360" height="170" rx="14" fill="#cfe9ff"/><path d="M0 108h360v48q0 14-14 14H14q-14 0-14-14Z" fill="#5b95dc"/>
      <g transform="translate(${tower === 'слева' ? 42 : 318} 108)"><path d="M-13 0-8-62H8L13 0Z" fill="#fff"/><path d="M-11-22-9-42H9l2 20Z" fill="#e8604f"/><path d="M-11-62h22v-13h-22Z" fill="#ffd257"/><path d="M-14-75 0-88l14 13Z" fill="#33406f"/></g>
      <g transform="translate(180 50)"><path d="M-3 26h6v32h-6Z" fill="#8a94b8"/><circle r="28" fill="#fff" stroke="#33406f" stroke-width="4"/>${[0, 90, 180, 270].map(a => `<path d="M0-24v5" stroke="#33406f" stroke-width="3" transform="rotate(${a})"/>`).join('')}${hand((scene.time[0] % 12 + scene.time[1] / 60) * 30, 12, 5)}${hand(scene.time[1] * 6, 20, 3)}</g>
      <g transform="translate(${tower === 'слева' ? 288 : 72} 74)"><path d="M-3 12h6v22h-6Z" fill="#8a6a4c"/><rect x="-46" y="-14" width="92" height="28" rx="6" fill="#fff6da" stroke="#8a6a4c" stroke-width="3"/><text y="6" text-anchor="middle" font-size="15" font-weight="700" fill="#4b3a2a">Причал ${pier}</text></g>
      ${scene.boats.map((flag, i) => `<g transform="translate(${10 + step * (i + .5)} ${132 + i % 2 * 9})"><path d="M-17 0h34l-7 13h-20Z" fill="#33406f"/><path d="M0 0v-22" stroke="#33406f" stroke-width="3"/>${flag ? '<path d="M1-22l15 5-15 5Z" fill="#e8604f"/>' : ''}</g>`).join('')}</svg>`
  }

  labsByWorld.senses = {
    inside: lab(({ start, add, finish, slider }) => {
      const board = start('Помогут ли лишние попытки?', 'Луми решает одну задачу несколько раз и берёт самый частый ответ. Меняй число попыток. Потом сделай Луми таким, чтобы он чаще ошибался, чем угадывал.')
      const single = slider(board, 'single', 'Верных ответов из 100 с одной попытки', 10, 90, 60)
      const tries = slider(board, 'tries', 'Число попыток', 1, 15, 5)
      const [first, second] = board.querySelectorAll('input')
      first.step = 5
      second.step = 2
      const bars = add(board, 'div', '', 'g-bars ask-bars safe-bars')
      const price = add(board, 'p', '', 'small')
      const result = finish('Попытки считаем независимыми, а у настоящей модели ошибки часто повторяются. Рассуждающая модель пишет один длинный черновик. Голосование показывает ту же мысль проще, лишние вычисления помогают не всегда.',
        'https://arxiv.org/abs/2203.11171', 'Работа о выборе самого частого ответа')
      return () => {
        const p = single() / 100
        const n = tries()
        // The chance that more than half of n independent tries are right.
        let chance = 0
        for (let k = (n + 1) / 2; k <= n; k++) {
          let ways = 1
          for (let i = 1; i <= k; i++) ways = ways * (n - k + i) / i
          chance += ways * p ** k * (1 - p) ** (n - k)
        }
        bars.innerHTML = [['Одна попытка', p], ['Большинство', chance]].map(([name, value]) => `<div><b>${name}</b><span class="meter"><i style="width:${100 * value}%"></i></span><span>${Math.round(100 * value)} %</span></div>`).join('')
        // Only 3 of the possible odd numbers takes another ending.
        const times = `${n} ${n === 3 ? 'раза' : 'раз'}`
        price.textContent = `Токенов и времени уйдёт больше в ${times}`
        price.hidden = n === 1
        result.textContent = n === 1 ? 'Пока выбирать не из чего. Добавь попытки.'
          : p > .5 ? `Луми чаще прав, чем нет, и большинство надёжнее одной попытки. Но за это платишь в ${times} больше.`
          : p === .5 ? 'Каждый ответ как бросок монеты. Сколько ни повторяй, надёжнее не станет.'
          : 'Луми чаще ошибается, и большинство закрепляет ошибку. Здесь нужны подсказка, источник или другая модель.'
      }
    }),
    practice: lab(({ start, add, finish, change, choices, data }) => {
      const board = start('Всё ли верно в описании?', 'Луми описал фото гавани. Отметь фразы, в которых он ошибся, и сверь их с картинкой.')
      const shot = choices(board, 'shot', 'Фото', ['Фото 1', 'Фото 2'])
      const picture = add(board, 'div', '', 'see-harbour')
      const list = add(board, 'div', '', 'rs-papers')
      list.setAttribute('role', 'group')
      list.setAttribute('aria-label', 'Фразы Луми. Отметь ошибочные')
      const marks = () => Number.isInteger(data['marks' + shot()]) ? data['marks' + shot()] : 0
      const buttons = phrases.map((_, i) => {
        const item = add(list, 'button', '', 'choice')
        item.type = 'button'
        item.onclick = () => {
          data.checked = false
          change('marks' + shot(), marks() ^ (1 << i))
        }
        return item
      })
      const verify = add(add(board, 'div', '', 'actions'), 'button', 'Сверить с фото', 'primary')
      verify.type = 'button'
      verify.onclick = () => change('checked', shot() + 1)
      const result = finish('Картинка и ошибки придуманы. Но сбиваются модели именно в таком: в счёте, в стрелках часов, в мелких цифрах, в «слева» и «справа». На важном фото проверяй каждую такую фразу.')
      return () => {
        const scene = harbours[shot()]
        const truth = facts(scene)
        const checked = data.checked === shot() + 1
        picture.innerHTML = harbour(scene)
        let missed = 0, extra = 0
        buttons.forEach((item, i) => {
          const marked = Boolean(marks() & (1 << i))
          const wrong = scene.told[i] !== truth[i]
          if (wrong && !marked) missed++
          if (!wrong && marked) extra++
          item.setAttribute('aria-pressed', marked)
          item.textContent = phrases[i](scene.told[i]) + (checked && wrong ? ` · на самом деле ${truth[i]}` : checked ? ' · верно' : '')
        })
        result.textContent = !checked ? 'Сначала отметь ошибки сам. Потом сверься.'
          : missed || extra ? `Пропущено ошибок ${missed}, лишних отметок ${extra}. Посмотри на фото ещё раз.`
          : `Все ошибки найдены, их ${truth.filter((value, i) => value !== scene.told[i]).length}. Гладкое описание не заменило взгляда на фото.`
      }
    })
  }
})()
