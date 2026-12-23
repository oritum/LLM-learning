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
    const step=validPart(key,Number(n))?Number(n)-1:state[key].at
    return '#theory'+returnPath(key,step,Object.hasOwn(depths,level)?level:'basic')
  }

  function introduction(key,step,level){
    const lesson=theory[key],basic=level==='basic'
    const n=basic?step+1:lesson.focus[level==='inside'?0:1]
    const part=lesson.parts[n-1]
    const href=chapter(key,n)+returnPath(key,step,level)
    return `<div class="lesson-note${basic?'':' lesson-note-deep'}">
      ${basic?`<p>${part.intro}</p>`:''}
      <a href="${href}" aria-label="Теория к опыту. ${part.heading}">${icon('book',17)}${basic?'Теория к опыту':'Теория · '+part.heading}${icon('chevron',14)}</a>
    </div>`
  }

  // Reconstruct a known course route instead of accepting an arbitrary return URL.
  function origin(query){
    const [key,n,level]=new URLSearchParams(query).get('from')?.split('.')||[]
    if(!validPart(key,Number(n))||!Object.hasOwn(depths,level))return {suffix:'',back:''}
    const href=route(key,Number(n)-1,level)
    return {
      suffix:returnPath(key,Number(n)-1,level),
      back:`<a class="inline book-back" href="${href}">${icon('back',16)}Вернуться к опыту</a>`
    }
  }

  const normal=text=>text.toLowerCase().replaceAll('ё','е').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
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
        <label>${icon('lens',18)}<input type="search" autocapitalize="off" autocomplete="off" aria-label="Поиск по учебнику" placeholder="Поиск по учебнику"></label>
      </div>
      <div class="sr" role="status"></div>
      <div class="book-list"></div>
    </div>`
    const list=main.querySelector('.book-list'),field=main.querySelector('input')
    function fill(){
      const q=normal(field.value)
      let count=0
      list.innerHTML=atlas.map(([group,,members])=>{
        const links=members.map(key=>{
          const ch=theory[key]
          const i=q?ch.parts.findIndex(p=>normal([p.heading,...p.body.filter(b=>typeof b==='string')].join(' ')).includes(q)):-1
          if(q&&i<0&&!normal([ch.title,ch.topics,ch.lead,worlds[key].name,group].join(' ')).includes(q))return ''
          count++
          return `<li><a href="${chapter(key,i+1)+suffix}">
            <span class="book-no">${number(key)}</span>
            <span><strong>${ch.title}</strong><small>${i>=0?ch.parts[i].heading:ch.topics}</small></span>
            ${icon('chevron',17)}
          </a></li>`
        }).join('')
        return links?`<section><h3>${group}</h3><ol>${links}</ol></section>`:''
      }).join('')
      main.querySelector('[role="status"]').textContent='Найдено глав · '+count
      if(!count){
        list.innerHTML=`<p>Ничего не найдено. Попробуй короткое слово, например «вес».</p><button class="inline">Показать все главы</button>`
        list.querySelector('button').onclick=()=>{field.value='';fill();field.focus()}
      }
    }
    field.oninput=fill
    fill()
  }

  function figure(block){
    const {kind,caption,items,rows}=block
    let body
    if(kind==='chain'){
      body=`<ol class="book-chain">${items.map((t,i)=>`<li>${i?icon('arrow',16):''}<span>${t}</span></li>`).join('')}</ol>`
    }else if(kind==='bars'){
      body=items.map(([label,value,total])=>`<div class="book-bar"><b>${label}</b>
        <span><i style="width:${100*value/total}%"></i></span>
        <strong>${value.toLocaleString('ru')}${total===100?' %':' из '+total}</strong></div>`).join('')
    }else{
      const [head,...data]=rows
      body=`<table aria-label="${caption}"><thead><tr>${head.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
        <tbody>${data.map(([label,...rest])=>`<tr><th scope="row">${label}</th>${rest.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    }
    return `<figure class="book-${kind}"><figcaption>${caption}</figcaption>${body}</figure>`
  }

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
          ${p.body.map(item=>typeof item==='string'?`<p>${item}</p>`:figure(item)).join('')}
          <a class="book-try" href="${route(key,i)}">${icon('spark',17)}<span>Опыт ${i+1} · ${scenes[key][i][0]}</span>${icon('arrow',16)}</a>
        </section>`).join('')}
        <div class="book-recall">
          <h2>Проверь себя</h2>
          <p>${ch.check[0]}</p>
          <details><summary>Сверить ответ</summary><p>${ch.check[1]}</p></details>
        </div>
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
    // The first section relies on the opening example. Include it on direct entry.
    const anchor=current&&part>1&&validPart(key,part)?current.headings[part-1]:null
    const target=anchor||main.querySelector('h1')
    target.tabIndex=-1
    target.focus({preventScroll:true})
    if(anchor)anchor.scrollIntoView({block:'start'})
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
  return {resume,introduction,contentsHref,open}
})()
