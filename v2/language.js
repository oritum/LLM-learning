;(()=>{
'use strict'

scenes.tokens=[
  ['Сообщение для маяка','Три лампы показывают три двоичные цифры. Номера фрагментов придуманы для игры.',
    ['Посмотри, какой номер в таблице означает «Маяк». Восклицательный знак передаётся отдельно.','Отправь 5, затем 2. Лишнюю часть можно убрать.'],radio],
  ['Разбери новое слово','Наше правило выбирает самую длинную подходящую часть слева. У настоящих моделей бывают другие правила.',
    ['Сравни начало слова с записями в словаре. Подходят сразу две.','Сначала выбери «облако» целиком, затем «лёт».'],split],
  ['Куда исчез пробел?','Знак ␣ показывает пробел. В восстановленном тексте он снова становится пустым местом.',
    ['Сравни текст после запятой с образцом. Как начинается имя?','Выбери третий фрагмент, затем замени «Луми» на «␣Луми».'],repair],
  ['Сколько мест в посылке?','Одна ячейка хранит один номер токена. Сравниваем учебные словари на одном тексте.',
    ['Посчитай цветные части. Пробел и восклицательный знак тоже занимают место.','Если light и house объединить, из шести мест останется пять.'],packing]
]
scenes.vectors=[
  ['Нарисуй карту вкусов','Вкусы условные. Для каждого продукта задаём два числа от 1 до 3.',
    ['Сначала найди столбец по кислоте, затем строку по сладости.','Лимон поставь справа внизу, конфету слева вверху.'],place],
  ['Кто ближе к яблоку?','Измеряем расстояние по прямой. Сравниваем только два свойства на нашей карте.',
    ['Проверь, у кого с яблоком совпадает одно из двух чисел. Сколько клеток между ними?','У груши та же кислота, что у яблока. Сладость отличается всего на один шаг.'],near],
  ['Когда двух чисел мало','Каждый добавленный признак даёт ещё одну координату. Значения выбраны для опыта.',
    ['Два плода одинаково сладкие и кислые. Какое свойство различается?','У вишни есть одна крупная косточка, у клубники её нет. Добавь этот признак, затем найди вишню.'],extra],
  ['У одного ключа два смысла','В игре подсказки сдвигают точку по заданным правилам. Настоящая модель учится учитывать контекст.',
    ['Сначала выбери фразу. С чем связан ключ в ней — с дверью или с водой?','У двери выбери замок, у скалы — родник. Проверь обе фразы.'],contextKey]
]
labsByWorld.tokens={inside:dictionary,practice:filename}
labsByWorld.vectors={inside:angles,practice:retrieval}

// A reversible longest-prefix code. Unknown characters occupy a separate ID range.
const lexicon=['Море','!','?',',','Маяк','об','облако','лёт','Привет','Луми',' Луми',
  'маяк','light','house',' ','20','26','ключ','Билет','RT','-','42','.','pdf','Файл']
const dictionaries=[lexicon,lexicon.concat('lighthouse'),lexicon.concat('lighthouse','2026')]
const fallback=1000
function encode(text,dict=lexicon){
  const ids=[]
  while(text){
    let id=0,matched=''
    dict.forEach((piece,i)=>{
      if(piece.length>matched.length&&text.startsWith(piece)){id=i+1;matched=piece}
    })
    if(!matched){
      const cp=text.codePointAt(0)
      id=fallback+cp
      matched=String.fromCodePoint(cp)
    }
    ids.push(id)
    text=text.slice(matched.length)
  }
  return ids
}
function decode(ids,dict=lexicon){
  return ids.map(n=>n>=fallback?String.fromCodePoint(n-fallback):dict[n-1]).join('')
}
const piece=t=>safe(t).replaceAll(' ','<span class="lng-space" aria-hidden="true">␣</span><span class="sr"> пробел </span>')
const series=(ids,dict=lexicon)=>`<div class="lng-ribbon">${ids.map(id=>
  `<span class="lng-tile"><b>${piece(decode([id],dict))}</b><small>№ ${id}</small></span>`).join('')}</div>`
const idFor=s=>lexicon.indexOf(s)+1
const choice=(id,s,selected)=>button(id,`<b>${piece(s)}</b><small>№ ${idFor(s)}</small>`,'choice lng-piece',selected)
const board=html=>`<div class="board lng-board">${html}</div>`
const count=ids=>'Токенов <b>'+ids.length+'</b>'

function radio({root,d,save,finish}){
  const keys=[1,2,3,5],target='Маяк!'
  if(!Array.isArray(d.sent)||!d.sent.every(n=>keys.includes(n)))d.sent=[]
  function paint(){
    const message=decode(d.sent),ok=message===target
    const last=d.sent.at(-1),wrong=!target.startsWith(message)
    const bits=last?.toString(2).padStart(3,'0')
    redraw(root,`<p>Рация Луми передаёт только числа. Отправь на остров сообщение <b>«Маяк!»</b>. Нажимай на записи в таблице по порядку.</p>
      ${board(`<div class="choices">${keys.map(n=>choice('send'+n,lexicon[n-1])).join('')}</div>
        <div class="lng-radio">
          <div><small>Передано</small><b>${d.sent.join(' · ')||'—'}</b></div>
          <svg viewBox="0 0 120 50" aria-hidden="true"><path d="M2 25H118m-9-9 9 9-9 9" fill="none" stroke="var(--soft)" stroke-width="2.5"/>
          ${[0,1,2].map(i=>`<circle cx="${23+i*29}" cy="25" r="12" fill="${bits?.[i]==='1'?'#ffcb62':'var(--paper)'}" stroke="var(--soft)"/><text x="${23+i*29}" y="30" fill="${bits?.[i]==='1'?'#382900':'var(--text)'}" font-size="15" font-weight="650" text-anchor="middle">${bits?.[i]??'·'}</text>`).join('')}</svg>
          <div><small>На острове</small><b>${safe(message)||'…'}</b></div>
        </div>
        <p class="small" aria-live="polite">${last?'Последний номер '+last+' передан как '+bits+'.':'Лампа горит — 1, не горит — 0.'}</p>
        ${last?button('undo','Убрать последнее','inline'):''}`)}
      ${ok?explain('В электронных схемах удобно различать два состояния, 0 и 1. Ими можно записать любое целое число. По номерам 5 и 2 приёмник нашёл части текста в общей таблице. Это <b>словарь</b>, а номер записи — её <b>ID</b>.',true):
        wrong?explain('На острове получилось «'+safe(message)+'». Убери последнюю часть и сравни начало с образцом.'):
        last?'<p>Маяк получил первое слово. Чего не хватает в конце?</p>':''}`,id=>{
      if(id==='undo')d.sent.pop()
      else{
        if(ok)d.sent=[]
        if(wrong)d.sent.pop()
        d.sent.push(+id.slice(4))
      }
      if(decode(d.sent)===target)finish()
      save()
      paint()
    })
  }
  paint()
}

function split({root,d,finish,save}){
  const target='облаколёт',answer=encode(target)
  const options=['об','лёт','облако','маяк']
  function paint(){
    const n=Number.isInteger(d.step)&&d.step>0&&d.step<=answer.length?d.step:0,done=n===answer.length
    const sent=answer.slice(0,n),rest=target.slice(decode(sent).length)
    const miss=options[d.miss]
    redraw(root,`<p>Для полёта между островами Луми придумал <b>облаколёт</b>. Такого слова в словаре нет. Каждый раз отделяй слева самую длинную подходящую часть.</p>
      ${board(`<div class="sentence"><mark>${decode(sent)}</mark>${rest}</div>
        ${done?'':`<div class="choices">${options.map((s,i)=>choice('cut'+i,s)).join('')}</div>`}
        ${n?series(sent)+button('undo','Вернуть часть','inline'):''}`)}
      ${done?explain('Одно слово заняло два номера. Такие части текста называют <b>токенами</b>, а разбиение на них — <b>токенизацией</b>. Из знакомых частей можно записать даже выдуманное слово.',true):
        miss?explain(rest.startsWith(miss)?'«'+miss+'» подходит, но в словаре есть более длинное начало. Сравни первые шесть букв.':'Осталось «'+rest+'». Начало должно точно совпасть с выбранной частью.'):''}`,id=>{
      delete d.miss
      if(id==='undo')d.step=n-1
      else if(idFor(options[+id.slice(3)])===answer[n]){
        d.step=n+1
        if(d.step===answer.length)finish()
      }else d.miss=+id.slice(3)
      save()
      paint()
    })
  }
  paint()
}

function repair({root,d,save,finish}){
  const target='Привет, Луми!',parts=encode('Привет,Луми!')
  const options=['Луми',' Луми','Маяк']
  function current(){
    const ids=parts.slice()
    if(options[d.pick])ids[2]=idFor(options[d.pick])
    return ids
  }
  function paint(){
    const ids=current(),fixed=decode(ids)===target
    const good=d.slot===2
    redraw(root,`<p>На открытке должно быть <b>«Привет, Луми!»</b>. Выбери часть, которую нужно заменить. Значок <b>␣</b> показывает пробел.</p>
      ${board(`<div class="sentence" aria-live="polite">${decode(ids)}</div>
        <div class="choices lng-post">${ids.map((id,i)=>choice('part'+i,decode([id]),i===d.slot)).join('')}</div>
        ${fixed?button('again','Сравнить с ошибкой','inline'):good?`<b>На что заменим?</b><div class="choices">${options.map((s,i)=>choice('swap'+i,s,d.pick===i)).join('')}</div>`:''}`)}
      ${fixed?explain('Пробел приехал вместе с именем. В нашем словаре «Луми» и «␣Луми» — разные токены. Запятая получила свой номер. При сборке программа просто соединяет части в исходном порядке.',true):
        d.slot!=null&&!good?explain('Этот фрагмент уже на месте. Найди имя сразу после запятой.'):
        d.pick!=null?explain(d.pick===0?'Получилось то же самое. Ищи имя со знаком пробела слева.':'Имя изменилось. Нужно сохранить его и добавить пробел перед ним.'):''}`,id=>{
      if(id==='again'){delete d.pick;delete d.slot}
      else if(id.startsWith('part')){d.slot=+id.at(-1);delete d.pick}
      else{
        d.pick=+id.at(-1)
        if(decode(current())===target)finish()
      }
      save()
      paint()
    })
  }
  paint()
}

function packing({root,d,save,finish,award}){
  const ru='маяк 2026!',en='lighthouse 2026!'
  const left=encode(ru),counts=dictionaries.map(dict=>encode(en,dict))
  function paint(){
    const step=d.bonus?2:1,prediction=step===2?d.extra:d.answer
    const actual=counts[step],correct=prediction===actual.length
    const detail=step===1?'lighthouse':'2026'
    const sample=(name,ids,dict)=>`<div class="lng-sample"><b>${name}</b>${series(ids,dict)}<span>${count(ids)}</span></div>`
    redraw(root,`<p>Две надписи означают одно и то же. Как думаешь, какая займёт больше мест при передаче?</p>
      ${row([ru,en,'Поровну'],d.guess,'guess')}
      ${d.guess!=null?board(`${step===1?sample(ru,left,lexicon):''}
        ${sample(en,counts[step-1],dictionaries[step-1])}
        ${step===1?`<p class="small">${d.guess===1?'Прогноз совпал. ':''}В первом словаре «маяк» целиком, а «light» и «house» отдельно. Пробел тоже занимает место.</p>`:''}
        <b>${step===2?'Дополнительное испытание. ':''}Добавим «${detail}» целиком. Сколько мест займёт английская надпись теперь?</b>
        ${row(['4','5','6'],prediction-4,'size')}
        ${prediction!=null?sample('После изменения',actual,dictionaries[step]):''}`):''}
      ${prediction==null?'':correct?explain(step===1?'Мы объединили две части в одну. Длина текста осталась прежней, а токенов стало меньше. В настоящих моделях словари различаются, поэтому один текст может занимать разное число токенов.':'Вместо 20 и 26 теперь один токен 2026. По количеству цифр нельзя узнать, сколько номеров понадобится.',true):
        explain('Было '+counts[step-1].length+'. Сравни ряды до и после изменения. Две соседние части теперь передаются одним номером.')}
      ${correct&&step===1?button('bonus','Испытание · ещё короче','secondary'):''}
      ${step===2?button('back','Вернуться к сравнению','inline'):''}`,id=>{
      if(id.startsWith('guess')){d.guess=+id.at(-1);d.bonus=false}
      else if(id==='bonus'||id==='back')d.bonus=id==='bonus'
      else{
        const answer=+id.at(-1)+4
        if(step===1)d.answer=answer
        else d.extra=answer
        if(answer===actual.length)step===1?finish():award('tokens')
      }
      save()
      paint()
    })
  }
  paint()
}

function dictionary({root,d,save}){
  const samples=['маяк 2026!','lighthouse 2026!','Привет, Луми!','облаколёт','月 🌙']
  const text=typeof d.text==='string'?d.text:samples[1]
  root.innerHTML=`<h1>Один текст, два словаря</h1><p>Выбери пример или напиши короткую выдуманную фразу. Сравни номера и собери текст обратно.</p>
    ${board(`<div class="choices">${samples.map((s,i)=>button(i,s)).join('')}</div>
      <label>Пробная строка<input type="text" class="lng-input" autocomplete="off" maxlength="36" spellcheck="false"></label>
      <div class="lng-readout" aria-live="polite"></div>`)}
    <p class="small">Оба словаря берут самое длинное совпадение. Если записи нет, берём один символ Unicode и прибавляем 1000 к его коду. Вторая таблица дополнительно знает «lighthouse» и «2026». Номер служит адресом. Соседние номера могут принадлежать совсем разным фрагментам. У реальных токенизаторов свои правила и номера.</p>`
  const input=root.querySelector('input')
  input.value=text
  function update(){
    d.text=input.value
    const output=root.querySelector('.lng-readout')
    output.innerHTML=d.text?[lexicon,dictionaries[2]].map((dict,i)=>{
      const ids=encode(d.text,dict)
      return `<div class="lng-sample"><b>Словарь ${i?'Б':'А'}</b>${series(ids,dict)}<span>${count(ids)}</span></div>
        <p class="small">Из номеров собрано «<b class="lng-decoded">${safe(decode(ids,dict))}</b>»</p>`
    }).join(''):'В пустой строке нет токенов.'
    root.querySelectorAll('[data-do]').forEach((b,i)=>b.setAttribute('aria-pressed',d.text===samples[i]))
    save()
  }
  root.querySelectorAll('[data-do]').forEach((b,i)=>b.onclick=()=>{input.value=samples[i];update()})
  input.oninput=update
  update()
}

function filename({root,d,save}){
  const target='RT-42.pdf',inputs=['Файл RT-42.pdf','RT-42','RT-24.pdf',target],budget=5
  function paint(){
    const text=inputs[d.pick],ids=text?encode(text):[],fits=ids.length<=budget,exact=text?.includes(target)
    redraw(root,`<h1>Передай имя файла без потерь</h1><p>Для имени билета <b>RT-42.pdf</b> осталось пять токенов. Подбери строку, которая поместится целиком и сохранит точное имя с расширением.</p>
      ${board(`${row(inputs,d.pick,'file')}
        ${text?`<div class="lng-budget">${ids.map((n,i)=>`<span class="lng-tile${i>=budget?' lng-over':''}">${piece(decode([n]))}</span>`).join('')}</div>
        <b>Занято ${ids.length} из ${budget} · ${fits?'помещается':'лишних частей '+(ids.length-budget)}</b>
        <p>Точное имя ${exact?'сохранено':'не найдено'}</p>`:'<p class="small">Попробуй сначала отправить строку с пояснением.</p>'}`)}
      ${text?explain(!fits?'Пояснение и пробел расходуют два места. Попробуй убрать их, сохранив имя целиком.':!exact?'Сравни номер, точку и расширение. В лимит можно попасть даже с неправильным именем.':'Точное имя уместилось. При работе с агентом считай токены его токенизатором, учитывай остальной запрос и проверяй идентификатор посимвольно.',fits&&exact):''}
      <p class="small">Учебный лимит относится только к имени файла. В настоящем запросе место занимают также инструкции, история и другие данные.</p>`,id=>{
      d.pick=+id.at(-1)
      save()
      paint()
    })
  }
  paint()
}

// All coordinates in this world are hand-picked. The distances and rankings are computed.
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const num=(n,places=1)=>n.toLocaleString('ru',{maximumFractionDigits:places})
const fruit={
  lemon:['Лимон',[3,1],'<path d="M6 35Q-1 35 5 27Q3 7 27 6Q37 0 36 10Q38 29 14 33Z" fill="#ffdc55"/><path d="M10 24Q10 16 20 12" stroke="white" stroke-width="3"/>'],
  candy:['Конфета',[1,3],'<path d="M12 18 1 8 12 1 17 13M23 28 30 39 39 31 28 23" fill="#ffb963"/><g transform="rotate(-40 20 20)"><rect x="10" y="8" width="20" height="24" rx="6" fill="#ff7990"/><path d="M11 18 24 9M16 31 29 22" stroke="#fff" stroke-width="3"/></g>'],
  apple:['Яблоко',[2,2],'<path d="M20 13 17 3M20 10Q22 0 34 3Q32 12 20 10Z" fill="#6bcc84"/><path d="M20 12C39 3 41 25 31 36Q28 39 20 36Q11 39 8 35C-3 20 5 4 20 12Z" fill="#ff666d"/><path d="M10 22Q9 16 14 16" stroke="#fff" stroke-width="3"/>'],
  pear:['Груша',[2,3],'<path d="M19 10 22 2M20 9Q10 11 7 2Q17 0 20 9Z" fill="#51bf91"/><path d="M20 8Q27 8 28 15C30 23 37 21 33 32Q28 41 12 37C-1 31 11 21 12 17Q13 9 20 8Z" fill="#bddf69"/><path d="M12 30Q11 27 15 23" stroke="#fff" stroke-width="3"/>'],
  cherry:['Вишня',[2,3],'<path d="M13 27Q23 16 25 3Q34 9 32 24M24 6Q14 2 9 8Q17 13 24 6Z" fill="#57bb77"/><circle cx="28" cy="26" r="10" fill="#fd6b79"/><circle cx="13" cy="28" r="10" fill="#eb4659"/><path d="M7 27Q8 24 11 24" stroke="#fff" stroke-width="3"/>'],
  berry:['Клубника',[2,3],'<path d="M20 38C-5 19 4 6 20 9C37 5 44 19 20 38Z" fill="#fc6973"/><path d="M8 5 16 7 20 1 24 7 32 5 28 11 33 15 24 14 20 18 16 13 7 15 12 10Z" fill="#70d78e"/><path d="M12 20v1m8 0v1m7-2v1m-7 6v1" stroke="white" stroke-width="2.5"/>']
}
const art=name=>`<svg class="lng-fruit" viewBox="0 0 40 40" aria-hidden="true"><g stroke="#45355e" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none">${fruit[name][2]}</g></svg>`
const xy=n=>fruit[n][1]
const label=n=>fruit[n][0]
const coords=n=>xy(n).join(', ')
const positions=[3,2,1].flatMap(y=>[1,2,3].map(x=>[x,y]))
function chart(names,active,interactive=false){
  const line=!interactive&&active?'<svg class="lng-link" viewBox="0 0 90 90" aria-hidden="true">'+
    `<line x1="45" y1="45" x2="${xy(active)[0]*30-15}" y2="${105-xy(active)[1]*30}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 1.5"/></svg>`:''
  return `<div class="lng-plot">
    <div class="lng-scale lng-y"><b>Сладость →</b><span>3</span><span>2</span><span>1</span></div>
    <div class="lng-grid">${line}${positions.map(([x,y])=>{
      const name=names.find(n=>xy(n)[0]===x&&xy(n)[1]===y)
      const title=(name?label(name)+'. ':'')+'Кислота '+x+', сладость '+y
      const symbol=name?art(name):'<i></i>'
      if(interactive){
        if(names.length===2)return `<span aria-hidden="true">${symbol}</span>`
        return `<button data-do="cell${x}${y}" aria-label="${title}" aria-pressed="${active===x+''+y}">${symbol}</button>`
      }
      return name&&name!=='apple'?`<button data-do="${name}" aria-label="${title}" aria-pressed="${active===name}">${symbol}</button>`:
        `<span aria-hidden="true">${symbol}</span>`
    }).join('')}</div>
    <div class="lng-scale lng-x"><span>1</span><span>2</span><span>3</span><b>Кислота →</b></div>
  </div>`
}
function place({root,d,finish,save}){
  const tasks=['lemon','candy']
  function paint(){
    const n=[1,2].includes(d.placed)?d.placed:0,name=tasks[n]
    const active=typeof d.cell==='string'&&/^[1-3]{2}$/.test(d.cell)?d.cell:null
    const goal=name?xy(name):null
    const miss=active&&name?(+active[0]!==goal[0]?'По горизонтали нужна кислота '+goal[0]+'.':'По вертикали нужна сладость '+goal[1]+'.'):''
    redraw(root,`<p>Разложи продукты по вкусу. Выбери клетку на карте. Чем правее, тем кислее. Чем выше, тем слаще.</p>
      ${board(`<div class="lng-experiment">${chart(tasks.slice(0,n),active,true)}
        <div class="lng-legend">
          ${name?`<strong>Поставь на карту</strong><div class="lng-food">${art(name)}<b>${label(name)}</b></div>
            <div>Кислота <b>${goal[0]}</b><br>Сладость <b>${goal[1]}</b></div>`:''}
          ${tasks.slice(0,n).map(k=>`<div class="lng-food">${art(k)}${label(k)} · [${coords(k)}]</div>`).join('')}
          ${!name?button('again','Расставить заново','inline'):''}
        </div></div>`)}
      ${n===2?explain('Два свойства, или <b>признака</b>, определили место на карте. Его числа — <b>координаты</b>. Если записать их всегда в одном порядке, получится <b>вектор</b>. У лимона [3, 1], у конфеты [1, 3]. Порядок важен!',true):
        active?explain('Выбрана клетка ['+active[0]+', '+active[1]+']. '+miss):
        '<p class="small" role="status">'+(n?'Лимон на месте. Теперь поставь конфету.':'Сначала найди нужный столбец, затем строку.')+'</p>'}`,id=>{
      const cell=id.slice(4)
      if(id==='again'){delete d.cell;d.placed=0}
      else if(cell===goal.join('')){
        delete d.cell
        d.placed=n+1
        if(d.placed===2)finish()
      }else d.cell=cell
      save()
      paint()
    })
  }
  paint()
}
function near({root,d,save,finish}){
  const candidates=['lemon','pear','candy']
  const gap=k=>distance(xy('apple'),xy(k))
  const nearest=candidates.slice().sort((a,b)=>gap(a)-gap(b))[0]
  function paint(){
    const chosen=candidates.includes(d.selected)?d.selected:null
    const ok=chosen===nearest
    redraw(root,`<p>Луми хочет заменить яблоко похожим по вкусу продуктом. Выбери ближайшего соседа на карте или в списке.</p>
      ${board(`<div class="lng-experiment">${chart(['apple',...candidates],chosen)}
        <div class="lng-legend"><div class="lng-food">${art('apple')}<b>Яблоко [${coords('apple')}]</b></div>
          ${candidates.map(k=>button('pick-'+k,label(k)+' ['+coords(k)+']','choice',chosen===k)).join('')}
        </div></div>
        ${chosen?`<p><b>${label(chosen)}</b> · расстояние до яблока ${Number.isInteger(gap(chosen))?'':'≈ '}${num(gap(chosen))}</p>`:''}`)}
      ${chosen?explain(ok?'У груши и яблока одинаковая кислота, сладость отличается на шаг. Их векторы ближе всего. Похожим способом можно искать и слова, если научиться описывать их числами.':'До этой точки надо двигаться по диагонали. Найди продукт прямо над яблоком и сравни длину линии.',ok):''}`,id=>{
      d.selected=id.replace('pick-','')
      if(d.selected===nearest)finish()
      save()
      paint()
    })
  }
  paint()
}
function extra({root,d,save,finish}){
  const names=['berry','cherry'],features=['Красный цвет','Крупная косточка','Можно сварить варенье']
  const values=[[1,1],[0,1],[1,1]]
  const vectors=()=>names.map((k,i)=>values[d.feature]?xy(k).concat(values[d.feature][i]):xy(k))
  function paint(){
    const [a,b]=vectors(),delta=distance(a,b),distinct=delta>0
    const good=distinct&&d.guess===names.indexOf('cherry')
    redraw(root,`<p>У вишни и клубники на нашей карте совпали и кислота, и сладость. Луми видит две одинаковые точки. Добавь свойство, которое поможет их различить.</p>
      ${board(`<div class="lng-food">${art('cherry')} Вишня ${art('berry')} Клубника</div>
        ${row(features,d.feature,'feature')}
        <p class="small">Кислота · Сладость ${d.feature!=null?'· '+features[d.feature]+' (1 — да, 0 — нет)':''}</p>
        <div class="lng-pair">${[a,b].map((v,i)=>`<div><b>${i?'Б':'А'}</b>${v.map((n,j)=>`<span class="lng-tile ${j===2?'lng-third':''}">${n}</span>`).join('')}</div>`).join('')}</div>
        <div>Расстояние между точками <b>${delta}</b></div>
        ${distinct?'<b>В какой строке вишня?</b>'+row(['А','Б'],d.guess,'find'):''}`)}
      ${d.feature==null?'':!distinct?explain('У обоих плодов новый ответ одинаковый. Расстояние осталось нулевым. Какое свойство встречается только у одного?'):
        d.guess!=null?explain(good?'У вишни есть косточка. Третья координата разделила точки. Мы можем добавить ещё много чисел. Каждое даёт новое измерение. Для сравнения векторов компьютеру не нужно рисовать их на плоскости.':'В конце строки А стоит 0. У этого плода нет крупной косточки.',good):''}`,id=>{
      if(id.startsWith('feature')){d.feature=+id.at(-1);delete d.guess}
      else{
        d.guess=+id.at(-1)
        if(d.guess===names.indexOf('cherry')&&distinct)finish()
      }
      save()
      paint()
    })
  }
  paint()
}

function contextKey({root,d,save,finish,award}){
  const prompts=['Чтобы открыть дверь, возьми','Из скалы бьёт холодный','']
  const anchors=[[4,0],[0,4]]
  const labels=['Замок на двери','Родник','Нужно уточнить']
  if(!Array.isArray(d.solved))d.solved=[]
  function paint(){
    const n=d.prompt||0,phrase=prompts[n]
    const shift=Number(phrase.includes('дверь'))-Number(phrase.includes('скалы'))
    const point=[2+shift,2-shift]
    const gaps=anchors.map(a=>distance(point,a))
    const target=gaps[0]===gaps[1]?2:gaps.indexOf(Math.min(...gaps))
    const ok=target===d.guess,both=[0,1].every(i=>d.solved.includes(i))
    redraw(root,`<p>С чем связан «ключ» в каждой фразе? Сначала сделай выбор, потом посмотри, как сдвигается точка на карте смыслов.</p>
      ${board(`${row(['Фраза 1','Фраза 2',...(both?['Убрать подсказки']:[])],n,'phrase')}
        <div class="sentence">${phrase} <mark>ключ</mark></div>
        <p class="small">Номер слова «ключ» в словаре · ${idFor('ключ')}</p>
        ${row(labels,d.guess,'link')}
        ${d.guess!=null?`<div class="lng-meaning">
          <span>Замок</span><div><i style="--to:${point[1]*25}%"></i></div><span>Родник</span></div>
          <p class="small">Было [2, 2] · Стало [${point.join(', ')}]<br>Первое число за замок, второе за родник. Подсказка переносит единицу в свою сторону.</p>`:''}`)}
      ${d.guess==null?'':explain(ok?
        n===2?'Точка осталась посередине. У одного номера возможны разные смыслы. Спроси, о каком ключе речь.':
        both?'Номер «ключа» остался тем же. В языковой модели по номеру находят начальный вектор — <b>эмбеддинг</b>. Его координаты подбираются при обучении и редко имеют простые названия. Дальше вектор меняется с учётом слов вокруг.':
        'Слово «'+(n?'скалы':'дверь')+'» сдвинуло точку ближе к '+(n?'роднику':'замку')+'. Теперь выбери другую фразу.':
        n===2?'Обе точки одинаково близко. Как поступить, если данных мало?':'Посмотри, к какому краю приблизилась точка. Какое слово в начале фразы помогло?',ok)}
      ${both&&n!==2?'<p class="small">Дополнительное испытание · убери подсказки и выбери ответ ещё раз.</p>':''}`,id=>{
      if(id.startsWith('phrase')){d.prompt=+id.at(-1);delete d.guess}
      else{
        d.guess=+id.at(-1)
        if(d.guess===target){
          if(n===2)award('vectors')
          else if(!d.solved.includes(n)){
            d.solved.push(n)
            if([0,1].every(i=>d.solved.includes(i)))finish()
          }
        }
      }
      save()
      paint()
    })
  }
  paint()
}

function cosine(a,b){
  const length=Math.hypot(...a)*Math.hypot(...b)
  return length?a.reduce((sum,v,i)=>sum+v*b[i],0)/length:null
}
function angles({root,d,save}){
  runExperiment(root,d,save,({start,add,finish,slider})=>{
    const box=start('Когда важно направление','Поверни луч запроса к одному из двух примеров. Затем увеличь обе координаты вдвое. Изменится ли сходство?')
    box.classList.add('lng-board')
    const drawing=add(box,'div','','lng-rays')
    const controls=add(box,'div','','weights')
    const x=slider(controls,'x','Вправо',0,6,3)
    const y=slider(controls,'y','Вверх',0,6,1)
    const output=add(box,'b')
    const feedback=finish('Координаты здесь условные. Настоящие эмбеддинги обучаются, у отдельных чисел редко есть простые названия вроде «кислота». Вектор документа для поиска и вектор одного токена внутри модели служат разным целям. Сравнивай векторы из совместимых моделей.')
    const examples=[[3,1],[1,3]]
    return ()=>{
      const q=[x(),y()],sim=examples.map(v=>cosine(q,v))
      drawing.innerHTML=`<svg viewBox="0 0 305 192" role="img" aria-label="Два луча примеров и луч запроса с координатами ${q.join(' и ')}">
        <path d="M35 8V167H286" stroke="var(--soft)" fill="none"/>
        ${[...examples,q].map(([a,b],i)=>{
          const X=35+25*a,Y=167-25*b,c=['var(--good)','var(--blue)','var(--accent)'][i]
          return `<line x1="35" y1="167" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${i===2?3:7}" stroke-dasharray="${i===2?'5 2':'none'}"/><circle cx="${X}" cy="${Y}" r="${i===2?5:8}" fill="${c}"/>`
        }).join('')}
        <g font-size="15" font-weight="620"><text x="204" y="122" fill="var(--good)">А [3, 1]</text><text x="204" y="146" fill="var(--blue)">Б [1, 3]</text>
        <text x="204" y="48" fill="var(--accent)">Запрос</text><text x="204" y="70" fill="var(--accent)">[${q.join(', ')}]</text></g></svg>`
      output.textContent=sim[0]==null?'Сходство не определено':'Сходство с А — '+num(sim[0],3)+', с Б — '+num(sim[1],3)
      feedback.textContent=sim[0]==null?'У нулевого вектора нет направления. Сдвинь хотя бы один ползунок.':
        (sim[0]===sim[1]?'Углы одинаковые. ':'Меньший угол с лучом '+(sim[0]>sim[1]?'А':'Б')+'. ')+
        'Косинусное сходство сравнивает направления. У сонаправленных лучей результат равен 1 при любой длине. Сравни [3, 1] и [6, 2].'
    }
  })
}

function retrieval({root,d,save}){
  const docs=[
    {name:'Не отменять бронь',id:'R-42',cancel:false,v:[10,0]},
    {name:'Снять бронь',id:'R-24',cancel:true,v:[10,1]},
    {name:'Аннулировать резерв',id:'R-42',cancel:true,v:[10,2]}
  ]
  const filters=['Точный номер','Разрешена отмена']
  if(!Array.isArray(d.active))d.active=[]
  function paint(){
    const ranked=docs.map(doc=>({...doc,score:cosine([1,0],doc.v),
      pass:(!d.active.includes(0)||doc.id==='R-42')&&(!d.active.includes(1)||doc.cancel)})).sort((a,b)=>b.score-a.score)
    const top=ranked.find(doc=>doc.pass)
    const good=top.cancel&&top.id==='R-42'
    redraw(root,`<h1>Близко по смыслу. А по делу?</h1>
      <p>Запрос гостя — <b>«Отменить бронь R-42»</b>. Найди нужную запись. Сначала посмотри, что выбрал поиск по сходству, затем включай проверки.</p>
      ${board(`<div class="choices">${filters.map((t,i)=>button('filter'+i,t,'choice',d.active.includes(i))).join('')}</div>
        <div class="lng-docs">${ranked.map(doc=>`<div class="${!doc.pass?'lng-omit':doc===top?'lng-top':''}">
          <span>${doc.name} ${doc.id}</span><b>${num(doc.score,3)}</b><small>${doc===top?'Выбран':doc.pass?'В списке':'Исключён'}</small></div>`).join('')}</div>`)}
      ${explain(good?'«Аннулировать резерв» передаёт нужное действие. Точное совпадение номера и проверка разрешения убрали две похожие ошибки. Прочитай найденную запись перед действием.':
        !top.cancel?'Ближайшая запись содержит «не». Проверь, разрешено ли действие.':'Действие подходит, но номер другой. Как отсеять чужую бронь?',good)}
      <p class="small">Косинусное сходство посчитано для запроса [1, 0] и трёх учебных векторов [10, 0], [10, 1], [10, 2]. Номер и разрешение заданы отдельными полями. Поиск ничего не отменяет.</p>`,id=>{
      const i=+id.at(-1)
      d.active=d.active.includes(i)?d.active.filter(n=>n!==i):d.active.concat(i)
      save()
      paint()
    })
  }
  paint()
}
})()
