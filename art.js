const paths = {
  course:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5Q17 3 12 6V21',
  map:'M8 6H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2m8-8h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2M8 3h8v6H8zm0 12h8v6H8z',
  network:'M9.5 4.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M2 18a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0m15 0a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M12 7v5m-7.5 3.5V14q0-2 2-2h11q2 0 2 2v1.5',
  glossary:'M6 3h13v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm13 13H6a3 3 0 0 0-3 3M8 12l2.5-6H12l2.5 6M9 10.5h4.5',
  memo:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 12h8m-8 4h5',
  layers:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
  folder:'M2 6q0-2 2-2h5l2.5 3H20q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',
  clock:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 6v6l4 2',
  moon:'M21.3 13A9.4 9.4 0 1 1 11 2.7 7.65 7.65 0 0 0 21.3 13Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  arrow:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7 7-7-7 7-7', up:'M5 19 19 5M5 5h14v14',
  next:'m9 6 6 6-6 6', down:'m6 9 6 6 6-6',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M8 5.5h13M8 12h13M8 18.5h13M3 5.5h.6M3 12h.6M3 18.5h.6',
  cursor:'M9 9l12.5 4.5-5.5 2.2-2.4 5.9Z M3 3l2.4 2.4M2 10h3m5-8v3m4.5.5 2-2m-11 11-2 2',
  check:'m5 12 4.5 4.5L19 7', close:'M6 6l12 12M6 18 18 6',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8', play:'M6 3l14 9-14 9Z',
  info:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 11v6m0-10v.4',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0M16 16l5 5',
  test:'M8 5H5q-2 0-2 2v13q0 2 2 2h14q2 0 2-2V7q0-2-2-2h-3m-8-2h8v4H8zm0 11 3 3 5-6',
  print:'M6 9V3h12v6M6 17H2v-6q0-2 2-2h16q2 0 2 2v6h-4m-12-3h12v8H6zm11-2h1',
  link:'M10 13a4 4 0 0 0 6 0l4-4a4.25 4.25 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4.25 4.25 0 0 0 6 6l2-2',
  flag:'M5 22V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1',
  spark:'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9Zm9-2v6m-3-3h6',
  book:'M4 19a3 3 0 0 1 3-3h13V3H7a3 3 0 0 0-3 3v13a2 2 0 0 0 2 2h14M9 3v7l2-1.5 2 1.5V3',
  menu:'M3 5h18M3 12h18M3 19h18'
}
function icon(key,size=20) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}

// Isometric drawing shared by the cover and the lesson illustrations.
function gradient(id,colors,vector='x2="0.95" y2="0.4"'){
  return `<linearGradient id="${id}" ${vector}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
}
function ball(id,x,y,r) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`
}
function sphere(id,a,b,c){
  return `<radialGradient id="${id}" cx=".32" cy=".18" r=".85"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset=".9" stop-color="${c}"/><stop offset="1" stop-color="${b}"/></radialGradient>`
}
function cube(x,y,d,colors) {
  return `<g transform="translate(${x} ${y}) scale(${d/20})" stroke="white" stroke-width=".7" stroke-opacity=".46" stroke-linejoin="round">
  <path d="M0-11 20 0 0 11-20 0Z" fill="${colors[0]}"/><path d="M-20 0 0 11V33L-20 22Z" fill="${colors[1]}"/><path d="M20 0 0 11V33L20 22Z" fill="${colors[2]}"/></g>`
}
function plate(x,y,s,face,edge,content='',h=21) {
  const plane='M-132-10 -18-72Q0-81 18-72L132-10Q149 0 132 10L18 72Q0 81-18 72L-132 10Q-149 0-132-10Z'
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-140.5 0h281v${h}q0 5-8.5 10L18 ${h+72}q-18 9-36 0l-114-62q-8.5-5-8.5-10Z" fill="${edge}" stroke="#fff" stroke-width=".7" stroke-opacity=".75"/>
    <path d="${plane}" fill="${face}" stroke="white" stroke-width="1.45"/>
    <path d="${plane}" transform="scale(.958 .936)" fill="none" stroke="white" stroke-width=".8" opacity=".55"/>
    ${content}
  </g>`
}
function cover() {
  const lilac=['#ece8ff','#c4abff','#9168fa'], blue=['#edfcff','#a2d2ff','#7389fb']
  const routes=['M-40 165 92 237H155L267 176','M55 345 170 282H226L301 241','M24 26 169 106H222L309 154','M177 0 302 69V117','M-15 113 223 243','M273 402 370 347H445L650 234','M356 233 478 301H543L675 373','M390 171 521 99H577L668 48','M411 215 524 154H602L671 116','M355 117 575-4','M399 236H517L675 150','M470 200 605 274H655','M112 393 286 298']
  const nodes=[[0,-53],[-47,-28],[47,-28],[-94,-2],[0,-2],[94,-2],[-47,24],[47,24],[0,49]]
  const net=`<g stroke="#8253f5" stroke-width="3.6" stroke-linecap="round" fill="none">
    <path d="M0-60-94-9 0 43 94-9 0-60V43M-94-9H94M-47-35 47 17M47-35-47 17" opacity=".64"/>
    <path d="M-47-35H47L47 17H-47Z" opacity=".3" stroke-width="2"/>
    </g>${nodes.map(([x,y],i)=>`<ellipse cx="${x+2}" cy="${y+2}" rx="${i===4?19:13}" ry="6" fill="#704bfa" opacity=".35" filter="url(#soft)"/>${ball(i===4?'indigo':'violet',x,y-9,i===4?17:10)}`).join('')}`
  const wires = Array.from({length:6},(_,i)=>`<path stroke="white" stroke-width="1.5" opacity=".65" d="M${-105+i*12} ${39+i*6.5}v-9M${105-i*12} ${39+i*6.5}v-9"/>`).join('')
  const tile=(x,y,angle,content)=>`<g transform="translate(${x} ${y}) rotate(${angle}) skewY(-5)">
    <rect x="-34" y="-18" width="72" height="68" rx="17" fill="#5833dc" opacity=".22" filter="url(#haze)"/>
    <rect x="-34" y="-29" width="74" height="70" rx="17" fill="url(#tokenEdge)" stroke="#b3a3fc" stroke-width=".75"/>
    <rect x="-37" y="-35" width="72" height="70" rx="17" fill="url(#ivory)" stroke="white" stroke-width="2"/>
    <g fill="none" stroke="url(#glyph)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${content}</g></g>`
  return `<svg class="cover-art" aria-hidden="true" viewBox="0 0 640 390" fill="none">
    <defs>
      <pattern id="lattice" width="98" height="54" patternUnits="userSpaceOnUse"><path d="m0 0 98 54M0 54 98 0" stroke="#8b7bdf" stroke-width=".8" opacity=".28"/></pattern>
      <filter id="soft" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
      <filter id="haze" x="-70%" y="-100%" width="240%" height="300%"><feGaussianBlur stdDeviation="12"/></filter>
      ${gradient('glass',['#efecff','#fafbff','#c1c6ff','#f2efff'],'x2=".8" y2="1"')}
      ${gradient('ivory',['#fff','#fcfdff','#e4e2ff'],'x2=".45" y2="1"')}
      ${gradient('rim',['#ad9afd','#d3d2ff','#927ffa','#edeaff','#a99bf6','#8867ef','#cbc0ff','#a390fa','#e3deff'])}
      ${gradient('tokenEdge',['#cecaff','#a089f4','#c4bafa','#d7d7ff','#b1a1f8'])}
      ${gradient('iris',['#d4c1ff','#9671ff','#5924ff','#7c56ff','#bda0ff'],'x2=".9" y2=".4"')}
      ${gradient('deep',['#7347f6','#9873ff','#6134fc','#9f7afc','#5222f2','#3814c9','#6932ef','#8856ff'])}
      ${gradient('glyph',['#a38afe','#6840ee','#5323db'],'x2=".3" y2="1"')}
      ${sphere('violet','#fff','#9d7aff','#5225df')}${sphere('indigo','#efeaff','#7741ff','#3210ad')}
    </defs>
    <rect width="640" height="390" fill="url(#lattice)"/>
    ${routes.map((d,i)=>`<path d="${d}" stroke="${i%3===1?'#9c7dff':'#ffffff'}" stroke-width="${i%3===1?1.6:2.4}" opacity=".86" stroke-linejoin="round"/>`).join('')}
    ${[[118,237],[222,106],[240,309],[521,99],[594,154],[477,301],[518,236],[140,198],[432,347],[302,70],[382,102],[161,287],[568,254],[97,265]].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="5" ry="3.2" fill="${i%2?'white':'#8659ff'}" stroke="${i%2?'#9769ff':'#fff'}" stroke-width="1.6"/>`).join('')}
    <ellipse cx="338" cy="303" rx="148" ry="52" fill="#7b4bf8" opacity=".29" filter="url(#haze)"/>
    ${plate(329,253,1.04,'url(#glass)','url(#rim)',wires,18)}
    <path d="m202 248 128-68 129 68-129 73Z" fill="#6631fd" opacity=".66" filter="url(#haze)"/>
    ${plate(329,204,1.014,'url(#iris)','url(#deep)',wires,22)}
    <path d="m207 202 122-65 122 65-122 67Z" fill="#2400c8" opacity=".49" filter="url(#haze)"/>
    ${plate(329,145,1,'url(#glass)','url(#rim)',net,19)}
    ${tile(135,113,-9,'<path d="M-16-14h30q6 0 6 6V7q0 6-6 6H-4l-11 8v-8h-1q-6 0-6-6V-8q0-6 6-6Z" fill="url(#glyph)" stroke="none"/><path d="M-11 0h.1m9.9 0h.1M9 0h.1" stroke="white"/>')}
    ${tile(529,102,13,'<path d="m-12-10-11 10 11 10M12-10 23 0 12 10M5-16-5 16"/>')}
    ${tile(523,285,-6,'<ellipse cy="-13" rx="17" ry="7" fill="url(#glyph)" stroke="none"/><path fill="url(#glyph)" stroke="none" d="M-17-8C-10-1 10-1 17-8V1C10 9-10 9-17 1ZM-17 5C-10 12 10 12 17 5V14C10 22-10 22-17 14Z"/>')}
    ${cube(138,282,20,blue)}${cube(429,53,13,lilac)}${cube(586,203,14,blue)}${cube(215,54,10,lilac)}
    ${ball('violet',182,222,7)}${ball('violet',484,189,6)}${ball('violet',398,333,7)}
  </svg>`
}

function spot(n) {
  const [pale,light,mid,ink]=[
    ['#f3edff','#d8caff','#ac87ff','#7140ec'],
    ['#e0fff7','#a5f5dc','#3cd7b3','#0aa28f'],
    ['#fff4e2','#ffdfa6','#ffb35b','#ee791d'],
    ['#eef5ff','#b6e1ff','#81adff','#3e67e4'],
    ['#ffeeff','#fcceec','#f682c3','#ce4295']
  ][[0,1,2,3,4,0,3,1,0,2,0][n-1]]
  const id=`p${n}`,g=`url(#${id}g)`,f=`url(#${id}f)`,e=`url(#${id}e)`, b=(x,y,r)=>ball(id,x,y,r)
  const stack=(x,y,s)=>[34,16,-2].map((h,i)=>plate(x,y+h*s,.325*s,[mid,light,f][i],e,'',31)).join('')
  const chip=(x,y,z,w,t)=>`<g transform="translate(${x} ${y}) rotate(${z})">
    <rect x="3" y="6" width="${w}" height="34" rx="9" fill="${e}"/><rect width="${w}" height="34" rx="9" fill="${f}" stroke="white" stroke-width="1.5"/>
    <text x="${w/2}" y="23" text-anchor="middle" fill="${ink}" font-size="18" font-weight="700">${t}</text></g>`
  const mesh=`<g stroke="${mid}" stroke-width="2" fill="none">`
  const doc=`<g transform="translate(48 26) skewY(-10)"><rect width="74" height="90" rx="12" fill="${e}"/><rect x="-5" y="-6" width="74" height="90" rx="12" fill="${f}" stroke="white"/><path d="M10 13h32M10 29h44M10 45h44M10 61h28" fill="none" stroke="${mid}" stroke-width="5" stroke-linecap="round"/></g>`
  const drawings=[
    stack(96,45,1.11),
    chip(29,44,-13,48,'То')+chip(84,28,8,50,'ке')+chip(74,79,-8,43,'н')+b(135,86,5),
    mesh+[48,138].map((x)=>[44,86].map((y)=>[25,65,105].map(o=>`<path d="M${x} ${y}L93 ${o}"/>`).join('')).join('')).join('')+'</g>'+[[48,44],[48,86],[138,44],[138,86],[93,25],[93,65],[93,105]].map(([x,y])=>b(x,y,12)).join(''),
    [0,1,2].map(j=>`<g transform="translate(${35+34*j} ${80-21*j}) scale(1 1)"><path d="M-13 0H13V${20+21*j}Q0 ${33+21*j}-13 ${20+21*j}Z" fill="${e}"/><ellipse rx="13" ry="7" fill="${pale}" stroke="${light}"/></g>`).join('')+b(141,28,11),
    chip(27,40,-8,93,'Агент')+chip(90,72,8,59,'…'),
    `<g transform="translate(95 65) rotate(9)"><path d="M-52 32 -11-40Q0-57 11-40L52 32Q62 53 40 53H-40Q-62 53-52 32Z" fill="${e}"/><path d="M-54 26 -14-45Q-4-62 7-45L48 26Q58 47 36 47H-42Q-64 47-54 26Z" fill="${f}" stroke="white"/><path d="M-4-15V9M-4 25v1" stroke="${ink}" stroke-width="10" stroke-linecap="round"/></g>`,
    doc+`<circle cx="111" cy="73" r="22" stroke="${ink}" fill="${pale}" opacity=".85" stroke-width="7"/><path d="m128 90 17 18" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>`,
    cube(85,49,40,[light,mid,ink])+cube(41,24,14,[pale,light,mid])+cube(135,70,14,[pale,light,mid]),
    `<path d="m46 87 44-65 43 65" fill="none" stroke="${mid}" stroke-width="4"/>`+[[48,82],[93,30],[138,82]].map(([x,y])=>cube(x,y,25,[light,mid,ink])).join(''),
    doc+`<circle cx="117" cy="87" r="27" fill="${g}"/><path d="m104 87 9 9 17-18" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" fill="none"/>`,
    `<g transform="rotate(10 90 70)"><path d="M69 72 59 132 83 119 96 133 98 74M94 71 104 134 118 116 137 122 115 62" fill="${e}"/>
      <circle cx="94" cy="54" r="46" fill="${e}"/><circle cx="89" cy="51" r="45" stroke="#fff" fill="${f}"/>
      <circle cx="89" cy="51" r="36" stroke="white" stroke-width="2" fill="${g}"/>
      <path d="M89 25 97 42 116 45 102 58 105 77 89 68 72 77 75 58 62 45 81 42Z" fill="${f}"/></g>`+b(152,46,7)+b(26,81,6)
  ]
  return `<svg class="spot" viewBox="0 0 180 140" aria-hidden="true">
    <defs>
      ${sphere(id,'#fff',mid,ink)}${gradient(id+'f',['white',pale,light],'x2=".55" y2="1"')}
      ${gradient(id+'g',[mid,ink])}${gradient(id+'e',[mid,light,mid,ink,mid,ink])}
      <radialGradient id="${id}s"><stop stop-color="${mid}" stop-opacity=".36"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="98" cy="113" rx="72" ry="16" fill="url(#${id}s)"/>
    ${drawings[n-1]}
  </svg>`
}
