'use strict'

const reader=(()=>{
  const bookmarkKey='llmlab.reader.2'
  let bookmark=null,current=null
  function validPart(key,n){
    return Object.hasOwn(theory,key)&&Number.isInteger(n)&&n>=1&&n<=theory[key].parts.length
  }
  function last(){
    if(!bookmark){
      const saved=loadData(bookmarkKey)
      if(typeof saved?.key==='string'&&validPart(saved.key,saved.part))bookmark=saved
    }
    return bookmark
  }
  function remember(key,part){
    if(bookmark?.key===key&&bookmark.part===part)return
    bookmark={key,part}
    try{localStorage.setItem(bookmarkKey,JSON.stringify(bookmark))}catch{warn()}
  }
  const chapter=(key,part=0)=>`#theory/${key}${part?'/'+part:''}`
  const resume=()=>last()?chapter(bookmark.key,bookmark.part):chapter(keys[0])
  const number=key=>String(keys.indexOf(key)+1).padStart(2,'0')
  const pageNumber=key=>`Глава ${keys.indexOf(key)+1} из ${keys.length}`
  const returnPath=(key,step,level)=>`?from=${key}.${step+1}.${level}`

  function contentsHref(){
    const [path,query]=location.hash.slice(1).split('?')
    const [key,n,level='basic']=path.split('/')
    if(key==='theory')return '#theory'+origin(query).suffix
    if(!keys.includes(key))return '#theory'
    if(n==='check'&&checks.has(key))return '#theory'+returnPath(key,0,'check')
    const step=validPart(key,Number(n))?Number(n)-1:state[key].at
    return '#theory'+returnPath(key,step,Object.hasOwn(depths,level)?level:'basic')
  }

  function introduction(key,step,level){
    const lesson=theory[key],basic=level==='basic'
    const n=basic?step+1:lesson.focus[level==='inside'?0:1]
    const part=lesson.parts[n-1]
    const href=chapter(key,n)+returnPath(key,step,level)
    return `<div class="lesson-note">
      <a href="${href}"${basic?` aria-label="Теория к опыту. ${part.heading}"`:''}>${icon('book',17)}${basic?'Теория к опыту':'Теория · '+part.heading}${icon('chevron',14)}</a>
    </div>`
  }

  // Reconstruct a known course route instead of accepting an arbitrary return URL.
  function origin(query){
    const [key,n,level]=new URLSearchParams(query).get('from')?.split('.')||[]
    const check=level==='check'&&checks.has(key)
    if(!validPart(key,Number(n))||!check&&!Object.hasOwn(depths,level))return {suffix:'',back:''}
    const href=check?`#${key}/check`:route(key,Number(n)-1,level)
    return {
      suffix:returnPath(key,Number(n)-1,level),
      back:`<a class="inline book-back" href="${href}">${icon('back',16)}Вернуться к ${check?'заданиям':'опыту'}</a>`
    }
  }

  const normal=text=>text.toLowerCase().replaceAll('ё','е').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
  const wordsOf=text=>text.match(/[a-zа-я0-9]+/g)||[]
  // Beginnings of words that readers search for but the chapters express differently,
  // with the sections that answer them. Leave out topics the book does not cover.
  const aliases=[
    ['ai',['intro/1','agent/1']],
    ['chatgpt gpt чат бот чатбот',['intro/3']],
    ['language model',['intro/1']],
    ['context',['words/2','generation/4']],
    ['prompt запрос',['ask/1']],
    ['few shot',['ask/2']],
    ['instruction',['agent/2']],
    ['token',['tokens/2']],
    ['vector',['vectors/1','library/3']],
    ['embedding',['vectors/4','library/3']],
    ['semantic similarity семантич',['vectors/2','library/3']],
    ['neural neuron network',['beacon/1','beacon/4']],
    ['layer',['beacon/4','attention/5']],
    ['weight parameter',['beacon/1','beacon/2','training/5']],
    ['machine машинн learning training',['training/1']],
    ['gradient loss',['training/1']],
    ['overfitting',['training/3']],
    ['fine tuning файнтюн pretrain pre post training instruction rlhf',['training/4']],
    ['инференс',['generation/1','training/5']],
    ['temperature сэмпл',['generation/3']],
    ['window',['generation/4']],
    ['knowledge cutoff',['training/4']],
    ['hallucination bias стереотип',['errors/1']],
    ['sycophancy',['errors/4']],
    ['search retriev извлечен',['library/1','library/3']],
    ['hybrid keyword',['library/3']],
    ['безопасн security',['safety/2','library/3','agent/1','trip/3']],
    ['privacy приватн конфиденц персональн',['safety/1']],
    ['injection инъекц',['safety/2']],
    ['reasoning thinking размышл',['senses/1']],
    ['мультимодальн multimodal vision image изображен',['senses/2']],
    ['speech audio речь распознаван',['senses/3']],
    ['мошенник фейк deepfake',['safety/3']],
    ['плагиат списыван авторство',['safety/4']],
    ['agent tool function calling api протокол',['agent/1']],
    ['memory state',['agent/2']],
    ['orchestrat',['agent/3']]
  ].map(([names,places])=>[names.split(' '),places])
  const endings=new Set(['',...`а я о е у ю ы и ь й ам ям ами ями ах ях ов ев ей ом ем ой ью ия ие ию ии ий ией ием иям иями иях
    ый ая яя ое ее ые ого его ому ему ым им ую юю ых их ыми ими ить ать`.split(/\s+/)])
  const isEnding=s=>endings.has(s)||endings.has(s.replace(/^[еая]?нн?/,''))
  // «токены» and «токенов» are one word with different endings. A soft sign pairs only
  // with soft endings: «сеть» and «сети» match, «веса» and «весь» do not.
  const soft=/^[ьиеюя]/
  function sameWord(a,b){
    let n=0
    while(n<a.length&&a[n]===b[n])n++
    for(;n>2;n--){
      const x=a.slice(n),y=b.slice(n)
      if((x==='ь'||y==='ь')&&!(soft.test(x)&&soft.test(y)))continue
      if(isEnding(x)&&isEnding(y))return true
    }
    return false
  }
  const isAlias=(name,w)=>name===w||w.length>2&&(name.startsWith(w)||name.length>3&&w.startsWith(name))
  function finds(text,place,query){
    const known=wordsOf(text),wanted=wordsOf(query)
    return wanted.length>0&&wanted.every(w=>known.some(t=>t.startsWith(w)||sameWord(t,w))||
      aliases.some(([names,places])=>places.includes(place)&&names.some(name=>isAlias(name,w))))
  }
  const written=body=>body.flatMap(item=>typeof item==='string'?[item]:item.kind==='more'?[item.title,...written(item.body)]:[])
  // The part of a chapter that answers the query: the exact phrase first, then its words in any form.
  function findPart(key,query){
    const texts=theory[key].parts.map(p=>normal([p.heading,...written(p.body)].join(' ')))
    const exact=texts.findIndex(text=>text.includes(query))
    return exact<0?texts.findIndex((text,i)=>finds(text,`${key}/${i+1}`,query)):exact
  }
  // The paragraph of a section that answers the query, with the matching words marked.
  function pointAt(section,query){
    const wanted=wordsOf(query)
    const fits=word=>wanted.some(w=>word===w||w.length>2&&word.startsWith(w)||sameWord(word,w))
    const hits=p=>new Set(wordsOf(normal(p.textContent)).filter(fits)).size
    const paragraphs=[...section.querySelectorAll('p')]
    const best=paragraphs.find(p=>normal(p.textContent).includes(query))||paragraphs.reduce((a,b)=>hits(b)>hits(a)?b:a)
    if(!hits(best))return null
    const walker=document.createTreeWalker(best,NodeFilter.SHOW_TEXT),nodes=[]
    while(walker.nextNode())nodes.push(walker.currentNode)
    for(const node of nodes)node.replaceWith(...node.data.split(/([a-zа-яё0-9]+)/i).map((text,i)=>{
      if(i%2===0||!fits(normal(text)))return text
      const mark=document.createElement('mark')
      mark.textContent=text
      return mark
    }))
    return best
  }
  const entry=([name,meaning,place,english],from='')=>{
    const [key,n]=place.split('/')
    return `<div class="book-term"><dt>${name}${english.toLowerCase()===name.toLowerCase()?'':` <small lang="en">${english}</small>`}</dt>
      <dd>${meaning} <a href="${chapter(key,n)+from}">${theory[key].parts[n-1].heading}</a></dd></div>`
  }
  function terms(){
    const sorted=glossary.toSorted((a,b)=>a[0].localeCompare(b[0],'ru'))
    main.innerHTML=`<div class="book-index wrap">
      <a class="inline" href="#theory">${icon('back',16)}Оглавление</a>
      <h1>Словарь</h1>
      <p>Термины учебника простыми словами. Ссылка ведёт в раздел, где термин объяснён на примере.</p>
      <dl class="book-terms">${sorted.map(term=>entry(term)).join('')}</dl>
    </div>`
  }
  function contents({suffix,back}){
    const mark=last(),start=resume()+suffix
    document.title='Теория · LLM Lab'
    main.innerHTML=`<div class="book-index wrap">
      ${back||`<a class="inline" href="#map">${icon('back',16)}Карта</a>`}
      <div class="book-cover">
        <div>
          <div class="book-eyebrow">${icon('book',19)} Учебник · ${keys.length} глав</div>
          <h1>Как работают LLM и агенты</h1>
          <p>От первого слова до помощника, который планирует поездку. Читай по порядку или найди свою тему. Все главы открыты без заданий.</p>
          <a class="primary book-resume" href="${start}">${mark?'Продолжить чтение':'Начать чтение'} ${icon('arrow',18)}</a>
          ${mark?`<p class="book-place">${number(mark.key)} · ${theory[mark.key].parts[mark.part-1].heading}</p>`:''}
        </div>
        <div class="book-cover-art" aria-hidden="true">${island('words')}</div>
      </div>
      <div class="book-find">
        <h2>Оглавление</h2>
        <a class="inline" href="#terms">${icon('text',17)}Словарь терминов</a>
        <label>${icon('lens',18)}<input type="search" autocapitalize="off" autocomplete="off" aria-label="Поиск по учебнику" placeholder="Поиск по учебнику"></label>
      </div>
      <div class="sr" role="status"></div>
      <dl class="book-terms"></dl>
      <div class="book-list"></div>
    </div>`
    const list=main.querySelector('.book-list'),field=main.querySelector('input'),meanings=main.querySelector('.book-terms')
    function fill(){
      const q=normal(field.value)
      let count=0
      // A query that names a term gets its meaning at once.
      const named=q.length>1?glossary.filter(([name,,,english])=>finds(normal(name+' '+english),'',q)).slice(0,3):[]
      meanings.innerHTML=named.map(term=>entry(term,suffix)).join('')
      list.innerHTML=atlas.map(([group,,members])=>{
        const links=members.map(key=>{
          const ch=theory[key]
          const i=q?findPart(key,q):-1
          const about=normal([ch.title,ch.topics,ch.lead,worlds[key].name,group].join(' '))
          if(q&&i<0&&!about.includes(q)&&!finds(about,key,q))return ''
          count++
          const found=i<0?suffix:`${suffix?suffix+'&':'?'}find=${encodeURIComponent(q)}`
          return `<li><a href="${chapter(key,i+1)+found}">
            <span class="book-no">${number(key)}</span>
            <span><strong>${ch.title}</strong><small>${i>=0?ch.parts[i].heading:ch.topics}</small></span>
            ${icon('chevron',17)}
          </a></li>`
        }).join('')
        return links?`<section><h3>${group}</h3><ol>${links}</ol></section>`:''
      }).join('')
      main.querySelector('[role="status"]').textContent=`Найдено глав · ${count}${named.length?', терминов · '+named.length:''}`
      if(!count){
        list.innerHTML=`<p>Ничего не найдено. Попробуй короткое слово, например «вес».</p><button class="inline">Показать все главы</button>`
        list.querySelector('button').onclick=()=>{field.value='';fill();field.focus()}
      }
    }
    field.oninput=fill
    fill()
  }

  // The way to a number is folded, so the section reads without it.
  const paragraph=item=>typeof item==='string'?`<p>${item}</p>`:item.kind==='more'?
    `<details class="book-more"><summary>${item.title}</summary>${item.body.map(paragraph).join('')}</details>`:figure(item)

  function article(key,part,{suffix,back}){
    const ch=theory[key],index=keys.indexOf(key),previous=keys[index-1],next=keys[index+1]
    const toc='#theory'+suffix
    const outline=ch.parts.map((p,i)=>`<li><a href="${chapter(key,i+1)+suffix}">${p.heading}</a></li>`).join('')
    document.title=ch.title+' · Теория · LLM Lab'
    main.innerHTML=`<div class="book-strip">
      <div class="wrap book-tools">
        ${back}
        <a href="${toc}" class="inline book-toc">${icon('lines',17)}Оглавление</a>
        <span>${pageNumber(key)}</span>
      </div>
    </div>
    <div class="book-layout wrap">
      <aside class="book-outline" aria-label="Разделы главы">
        <a class="book-eyebrow" href="${chapter(key)+suffix}">${icon('book',18)} В этой главе</a>
        <ol>${outline}</ol>
        <p>${icon('check',15)} Место чтения сохраняется</p>
      </aside>
      <article class="book-page">
        <div class="book-eyebrow">${icon(worlds[key].icon,18)}${atlas.find(g=>g[2].includes(key))[0]} · ${worlds[key].label}</div>
        <h1>${ch.title}</h1>
        <p class="book-lead">${ch.lead}</p>
        <details class="book-sections"><summary>Разделы главы · ${ch.parts.length}</summary><ol>${outline}</ol></details>
        ${ch.parts.map((p,i)=>`<section class="book-part">
          <h2 tabindex="-1">${p.heading}</h2>
          ${p.body.map(paragraph).join('')}
          <a class="book-try" href="${route(key,i)}">${icon('spark',17)}<span>Опыт ${i+1} · ${scenes[key][i][0]}</span>${icon('arrow',16)}</a>
        </section>`).join('')}
        <section class="book-short">
          <h2>Коротко</h2>
          <ul>${ch.parts.map(p=>`<li>${p.intro}</li>`).join('')}</ul>
        </section>
        <div class="book-recall">
          <h2>Проверь себя</h2>
          <p>${ch.check[0]}</p>
          <details><summary>Сверить ответ</summary><p>${ch.check[1]}</p></details>
          ${checks.has(key)?`<a class="book-try" href="#${key}/check">${icon('target',17)}<span>Три задания с новыми числами</span>${icon('arrow',16)}</a>`:''}
        </div>
        <section class="book-chat">
          <h2>${icon('chat',22)}Попробуй в своём чате</h2>
          ${ch.chat.map(item=>typeof item==='string'?`<p>${item}</p>`:`<blockquote>${item.request}</blockquote>`).join('')}
        </section>
        <div class="book-references"><h2>Источники к главе</h2>${ch.refs.map(ref=>{
          const [name,url]=readingSources[ref]
          return `<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ${icon('up',14)}</a>`
        }).join('')}</div>
        <div class="book-pager">
          <a class="inline book-prev" href="${previous?chapter(previous)+suffix:toc}">${icon('back',16)}${previous?'Предыдущая глава':'Оглавление'}</a>
          <a class="primary book-next" href="${next?chapter(next)+suffix:toc}">${next?'Следующая глава':'К оглавлению'}${icon('arrow',18)}</a>
        </div>
        ${next?`<p class="book-preview">Дальше · ${theory[next].title}</p>`:`<p class="book-preview">Ты дошёл до конца учебника. <a class="inline" href="#map">Карта опытов ${icon('arrow',15)}</a></p>`}
      </article>
    </div>`
    current={key,headings:[...main.querySelectorAll('.book-part h2')],links:[...main.querySelectorAll('.book-outline li a')]}
    setPart(part||1)
  }

  function setPart(n){
    if(n===current.part)return
    current.part=n
    current.links.forEach((link,i)=>{
      if(i===n-1)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
    remember(current.key,n)
  }

  // Record a section number instead of a pixel offset, which varies across screens.
  function track(){
    if(!current||!current.headings[0].isConnected)return
    const line=Math.max(92,innerHeight*.25)
    let n=1
    current.headings.forEach((el,i)=>{if(el.getBoundingClientRect().top<=line)n=i+1})
    setPart(n)
  }
  window.addEventListener('scroll',track,{passive:true})

  function open(){
    current=null
    const [path,query]=location.hash.split('?')
    const [,key,section]=path.split('/')
    const from=origin(query),part=Number(section)
    if(keys.includes(key))article(key,validPart(key,part)?part:0,from)
    else contents(from)
    const heading=current&&validPart(key,part)?current.headings[part-1]:null
    const sought=normal(new URLSearchParams(query).get('find')||'')
    const found=heading&&sought?pointAt(heading.parentElement,sought):null
    // The first section relies on the opening example. Include it on direct entry.
    const anchor=part>1?heading:null
    const target=found||anchor||main.querySelector('h1')
    found?.closest('details')?.setAttribute('open','')
    target.tabIndex=-1
    target.focus({preventScroll:true})
    if(found)found.scrollIntoView({block:'center'})
    else if(anchor)anchor.scrollIntoView({block:'start'})
    else window.scrollTo(0,0)
  }
  // A click on the current section after scrolling does not fire hashchange.
  window.addEventListener('click',e=>{
    if(!current||!main.contains(e.target)||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    const link=e.target.closest('.book-outline a,.book-sections a')
    if(link&&link.hash===location.hash){
      e.preventDefault()
      open()
    }
  })
  return {resume,introduction,contentsHref,open,terms}
})()
