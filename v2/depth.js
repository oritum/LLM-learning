'use strict'

const chapters={}
const labsByWorld={}

// Sliders and buttons stay in place when the experiment recalculates.
function runExperiment(root, data, save, build, heading='h1') {
  const draw = build({start,add,finish,change,choices,slider,data})
  draw()

  function add(parent, tag, text = '', className = '') {
    const element = root.ownerDocument.createElement(tag)
    if (className) element.className = className
    element.textContent = text
    parent.append(element)
    return element
  }

  function start(title, task) {
    add(root, heading, title)
    add(root, 'p', task)
    return add(root, 'div', '', 'board')
  }

  function finish(note, page, topic) {
    const result = add(root, 'p', '', 'feedback')
    result.setAttribute('role', 'status')
    const detail = add(root, 'p', note, 'small')
    if (page) {
      detail.append(' ')
      const link = add(detail, 'a', topic)
      link.href = page
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
    }
    return result
  }

  function change(field, value) {
    data[field] = value
    draw()
    save()
  }

  function choices(board, field, label, options, fallback = 0) {
    const group = add(board, 'div', '', 'choices')
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', label)
    const selected = () => Number.isInteger(data[field]) && options[data[field]] ? data[field] : fallback
    const buttons = options.map((name, index) => {
      const button = add(group, 'button', name, 'choice')
      button.type = 'button'
      button.setAttribute('aria-pressed', index === selected())
      button.onclick = () => {
        buttons.forEach((item, i) => item.setAttribute('aria-pressed', i === index))
        change(field, index)
      }
      return button
    })
    return selected
  }

  function slider(board, field, label, min, max, initial) {
    const wrapper = add(board, 'label', label + ' ')
    const value = add(wrapper, 'strong')
    const input = add(wrapper, 'input')
    input.type = 'range'
    input.min = min
    input.max = max
    input.value = Number.isInteger(data[field]) ? data[field] : initial
    input.setAttribute('aria-label', label)
    input.oninput = () => change(field, input.valueAsNumber)
    return () => {
      input.value = Number.isInteger(data[field]) ? data[field] : initial
      value.textContent = input.value.replace('-', '−')
      return input.valueAsNumber
    }
  }
}

function renderDepth(root, key, level, data, save) {
  if(labsByWorld[key])return labsByWorld[key][level]({root,d:data,save})
  const inside = { intro: letters, words: corpus, beacon: bias }
  const practice = { intro: timetable, words: autocomplete, beacon: dispatch }
  const build = (level==='inside' ? inside : practice)[key]
  runExperiment(root,data,save,build)

  function letters({start,add,finish,change,choices,data}) {
    const board = start('В каком слове ошибка?', 'У Луми три готовых ответа. Проверь их по буквам. Считай «А» и «а» вместе.')
    const words = ['Гавань', 'Ананас', 'Восход']
    const answers = [2, 2, 0]
    const word = choices(board, 'word', 'Слово', words)
    const claim = add(board, 'p')
    const trace = add(board, 'strong')
    const total = add(board, 'p')
    const actions = add(board, 'div', '', 'actions')
    const step = add(actions, 'button', 'Следующая буква', 'primary')
    const all = add(actions, 'button', 'Проверить целиком', 'secondary')
    step.type = all.type = 'button'
    const result = finish('Ответы Луми написаны заранее. В настоящем чате языковая модель может предложить число, а программа для проверки проходит слово буква за буквой.')
    return () => {
      const i = word()
      const chars = [...words[i].toLowerCase()]
      const field = 'step' + i
      const n = Number.isInteger(data[field]) && data[field] >= 0 && data[field] <= chars.length ? data[field] : 0
      const hits = chars.slice(0, n).filter(c => c === 'а').length
      const done = n === chars.length
      claim.textContent = `Ответ Луми для слова «${words[i]}» · букв «а» — ${answers[i]}`
      trace.textContent = chars.map((c, j) => j >= n ? '·' : c === 'а' ? '[а]' : c).join('  ')
      total.textContent = `Проверено ${n} из ${chars.length} · найдено «а» — ${hits}`
      step.textContent = done ? 'Сначала' : 'Следующая буква'
      step.onclick = () => change(field, done ? 0 : n + 1)
      all.disabled = done
      all.onclick = () => change(field, chars.length)
      if (done) {
        result.textContent = hits === answers[i]
          ? `Совпало. В слове «${words[i]}» действительно столько букв «а» — ${hits}.`
          : `Нашли ошибку! В слове «${words[i]}» три «а». Первая буква заглавная, и её тоже нужно учесть.`
      } else {
        result.textContent = `Дальше «${words[i][n]}». Увеличится ли счёт?`
      }
    }
  }

  function corpus({start,add,finish,slider}) {
    const board = start('Что изменит копия рассказа?', 'Продолжи «Ветер гонит…». Убери из набора все примеры с ветром, затем добавь четыре. Как изменятся доли?')
    add(board, 'p', '«Пастух гонит стадо» × 3')
    const copies = slider(board, 'copies', '«Ветер гонит тучи» ×', 0, 6, 1)
    const compare = add(board, 'div', '', 'comparison')
    const one = add(compare, 'div')
    const two = add(compare, 'div')
    const result = finish('Счётчик ищет точное совпадение с концом фразы. В современной языковой модели обученная сеть учитывает больше контекста и оценивает шансы следующего токена — кусочка текста.')
    return () => {
      const count = copies()
      const rows = [...Array(3).fill('пастух гонит стадо'), ...Array(count).fill('ветер гонит тучи')]
      function shares(width) {
        const r = countNext('ветер гонит',width,rows)
        const title = `<b>После «${r.tail.join(' ')}»</b>`
        if (!r.matches.length) return title + '<p>нет совпадений</p>'
        const percentages = ['стадо','тучи'].map(word => {
          const p = r.variants.find(v=>v.text===word)?.p || 0
          return word+' — '+(100*p).toLocaleString('ru', {maximumFractionDigits:1})+' %'
        })
        return title + distribution(r,['стадо','тучи']) + '<span class="small">'+percentages.join(', ')+'</span>'
      }
      one.innerHTML = shares(1)
      two.innerHTML = shares(2)
      if (!count) {
        result.textContent = 'По одному слову остались только примеры со стадом. По двум нет ни одной строки. Долю считать не из чего.'
      } else if (count === 1) {
        result.textContent = 'После «ветер гонит» вышло 100 %. Это всего один случай из одного. Другие продолжения вполне возможны.'
      } else {
        const leader = count === 3 ? 'оба слова равновероятны' : count > 3 ? 'чаще идут «тучи»' : 'чаще идёт «стадо»'
        result.textContent = `После «гонит» ${leader}. Копии одной строки меняют доли, хотя новых сведений о ветре в них нет.`
      }
    }
  }

  function bias({start,add,finish,change,slider}) {
    const board = start('Свет только для двух кораблей', 'Каждый корабль добавляет 1. Маяк светит при сумме от 1. Подбери постоянную прибавку сразу для всех четырёх случаев.')
    const offset = slider(board, 'bias', 'Прибавка', -2, 1, 0)
    const list = add(board, 'ul')
    const cases = [['Никого', 0, 0], ['Слева', 1, 0], ['Справа', 0, 1], ['Оба', 1, 1]]
    const lines = cases.map(() => add(list, 'li'))
    const actions = add(board, 'div', '', 'actions')
    const correct = add(actions, 'button', '', 'secondary')
    correct.type = 'button'
    const result = finish('Прибавку называют смещением. Два веса и смещение — три числа, которые можно настроить. Их называют параметрами. «Миллиард параметров» означает миллиард таких настраиваемых чисел. По этому числу нельзя сосчитать известные модели факты.')
    return () => {
      const b = offset()
      const errors = []
      cases.forEach(([name, left, right], i) => {
        const sum = left + right + b
        const light = sum >= 1
        const expected = Boolean(left && right)
        const sign = b < 0 ? '−' : '+'
        const wrong = light !== expected
        if (wrong) errors.push(expected ? 1 : -1)
        lines[i].textContent = `${name} · ${left} + ${right} ${sign} ${Math.abs(b)} = ${String(sum).replace('-', '−')} → ${light ? 'свет' : 'темно'}${wrong ? ' · ошибка' : ''}`
      })
      correct.textContent = errors.length ? 'Исправить по первой ошибке' : 'Сравнить без прибавки'
      correct.onclick = () => change('bias', errors.length ? b + errors[0] : 0)
      if (errors.length) {
        const tip = errors[0] > 0 ? 'Не хватило света. Прибавим 1' : 'Свет зажёгся зря. Вычтем 1'
        result.textContent = `Верно ${4 - errors.length} из 4. ${tip} во всех строках и снова проверим.`
      } else {
        result.textContent = 'Верно 4 из 4. Одного корабля теперь хватает лишь на ноль. Два дают единицу и включают свет.'
      }
    }
  }


  function timetable({start,add,finish,choices,slider}) {
    const board = start('Успеем к началу фильма?', 'Луми помогает с поездкой. Фильм начнётся в 18:00. В черновике ответа сказано «Успеем, до начала ещё 15 минут». Проверь, останется ли ответ верным, если автобус задержится.')
    const delay = slider(board, 'delay', 'Задержка в минутах', 0, 25, 0)
    const facts = add(board, 'p')
    const reply = choices(board, 'method', 'Что отправить', ['Отправить черновик', 'Сначала вызвать калькулятор'])
    const answer = add(board, 'strong')
    const result = finish('Черновик подготовлен заранее. Здесь агент — помощник, который может поручить вычисление программе и использовать результат в ответе. В этом опыте он знает время в пути точно.')
    return () => {
      const wait = delay()
      const left = 15 - wait
      facts.textContent = `Выезд в 17:30 + 15 минут в пути + ${wait} минут задержки.`
      const checked = left > 0 ? `До начала останется ${left} мин.` : left === 0 ? 'Приедем ровно к началу.' : `Опоздаем на ${-left} мин.`
      answer.textContent = reply() ? checked : 'Успеем, до начала ещё 15 минут.'
      result.textContent = reply()
        ? `Из 30 минут вычли 15 минут дороги и ${wait} минут задержки. Измени задержку и сравни с черновиком.`
        : wait ? 'Черновик не учёл задержку. Передай время и длительность поездки калькулятору.' : 'Пока черновик совпадает с расчётом. Добавь 20 минут задержки. Что ответит Луми?'
    }
  }

  function autocomplete({start,add,finish,choices}) {
    const board = start('Как проверить подсказки клавиатуры?', 'Собери автодополнение для сообщений. Попробуй учитывать одно и два последних слова. Проверь настройку на всех трёх фразах, включая ту, которой ещё не было.')
    const examples = ['Я читаю книгу','Снова читаю книгу','Вслух читаю стихи']
    add(board, 'p', 'Примеры на клавиатуре')
    const list = add(board, 'ul')
    for (const s of examples) add(list, 'li', s)
    const phrase = choices(board, 'phrase', 'Новое сообщение', ['Я читаю','Вслух читаю','Утром читаю'])
    const windowSize = choices(board, 'window', 'Сколько слов учитывать', ['Одно слово','Два слова'])
    const display = add(board, 'div')
    const result = finish('Счётчик требует точного совпадения. Обученная языковая модель умеет предлагать продолжения и для новых сочетаний слов. Отдельно проверяй знакомые и новые примеры.')
    return () => {
      const start = ['Я читаю','Вслух читаю','Утром читаю'][phrase()]
      const r = countNext(start, windowSize()+1, examples)
      display.innerHTML = r.matches.length ? distribution(r,['книгу','стихи']) : '<strong>Нет совпадений. Подсказка не показана.</strong>'
      result.textContent = !r.matches.length
        ? 'Полного совпадения нет. Сократи запрос до «читаю». Появится выбор, но исчезнет подсказка о времени.'
        : windowSize() ? 'Вся фраза встретилась один раз. Сравни с «Утром читаю».'
        : 'Слово «книгу» побеждает независимо от первого слова. Что потеряла клавиатура в сообщении «Вслух читаю»?'
    }
  }

  function dispatch({start,add,finish,choices,slider}) {
    const board = start('Можно ли доверить сети отправку?', 'Агент готовит письмо. Разрешаем отправку, только если текст готов и человек подтвердил отправку. Проверь, что произойдёт, если один сигнал станет слишком сильным.')
    const strength = slider(board, 'strength', 'Вес готового текста', 1, 3, 1)
    add(board, 'p', 'Вес подтверждения равен 1. Для отправки нужна сумма от 2.')
    const guard = choices(board, 'guard', 'Способ проверки', ['Только сумма', 'Ещё и проверка двух условий'])
    const list = add(board, 'ul')
    const items = cases.map(() => add(list, 'li'))
    const result = finish('Здесь всё происходит локально. Для реального действия программа отдельно проверяет разрешение пользователя. Менять веса языковой модели для этого не требуется.')
    return () => {
      const w = strength()
      let mistakes = 0
      cases.forEach(([ready, approved], i) => {
        const score = unit([ready,approved],[w,1],2)
        const both = ready && approved
        const send = guard() ? score.on && both : score.on
        if (send !== both) mistakes++
        items[i].textContent = `${ready?'Готово':'Черновик'} · ${approved?'есть согласие':'нет согласия'} · сумма ${score.sum} → ${send?'отправить':'ждать'}${send!==both?' · ошибка':''}`
      })
      result.textContent = mistakes ? 'Одного текста хватило для отправки без согласия. Добавь обязательную проверку условий.'
        : guard() ? 'Теперь при любом доступном весе нужно подтверждение. Измени вес и проверь ещё раз.'
        : 'Пока все четыре случая верны. Увеличь вес готового текста. Сохранится ли запрет на отправку без согласия?'
    }
  }
}
