'use strict'

const glyphs = {
  map:'M2.5 5 9 2.5 15 5l6.5-2.5V19L15 21.5 9 19l-6.5 2.5z M9 2.5V19m6-14v16.5',
  bot:'M12 7V3m-1.2 0h2.4M8 7h8q5 0 5 5v3q0 5-5 5H8q-5 0-5-5v-3q0-5 5-5Zm1 5v3m6-3v3M1 13v2m22-2v2',
  gem:'M7 3h10l5 6-10 13L2 9ZM2 9h20M7 3l5 19 5-19',
  star:'m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1Z',
  flag:'M5 21V4c5-4 9 3 15 0v11c-6 3-10-4-15 0',
  spark:'M10 3c1.2 7.2 2 8.2 9 9-7 1.2-7.8 2-9 10C9 14 8 13.2 1 12c7-.8 8-1.8 9-9ZM19 2v5m-2.5-2.5h5',
  bulb:'M9 18v-2c0-2-4-3-4-7a7 7 0 1 1 14 0c0 4-4 5-4 7v2H9zm1 3h4',
  arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',chevron:'m9 6 6 6-6 6',
  close:'m6 6 12 12M6 18 18 6',check:'m4 12 5 5L20 6',up:'M5 19 19 5M5 5h14v14',
  reset:'M3 4v7h7M3 11a9 9 0 1 1 2 7',info:'M12 11v6m0-10v.5M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0',
  moon:'M21.3 13A9.4 9.4 0 1 1 11 2.7 7.6 7.6 0 0 0 21.3 13Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5Q17 3 12 6V21',
  lens:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  bag:'M8 7V5q0-2 2-2h4q2 0 2 2v2M4 7h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Zm-2 5q10 4 20 0m-10 1v3',
  menu:'M4 6h16M4 12h16M4 18h16',lines:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  target:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-5 0h.1',
  network:'M6 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0m0 14a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16-7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 6l10 5m0 2L6 18',
  text:'M5 5V3h14v2m-7-2v18m-4 0h8',chat:'M8 17 3 21v-5q-1-2-1-5c0-5 4-8 10-8s10 3 10 8-4 8-10 8q-2 0-4-2ZM8 10h.1m4 0h.1m4 0h.1',
  ship:'M2 11 12 7l10 4-4 7H6ZM7 9V4h10v5m-5-2v10M2 21h20',
  pen:'M3.5 20.5 5 15 16.5 3.5l4 4L9 19ZM13.5 6.5l4 4',
  shield:'M12 2.8l7.5 2.8v6q0 7-7.5 9.9-7.5-2.9-7.5-9.9v-6ZM8.4 12l2.6 2.6 4.7-5.2',
  eye:'M1.8 12Q6.2 5 12 5t10.2 7Q17.8 19 12 19T1.8 12ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0'
}
function icon(name,size=20){
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]}"/></svg>`
}
let artId=0
function gradient(name,stops,coords='x2="0.25" y2="1"'){
  return `<linearGradient id="${name}" ${coords}>${stops.map((s,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${s}"/>`).join('')}</linearGradient>`
}
function sparkle(x,y,r,color='white'){
  return `<path d="M0-12Q1-1 10 0 1 1 0 12-1 1-10 0-1-1 0-12" transform="translate(${x} ${y}) scale(${r/12})" fill="${color}"/>`
}
function lumi(mood='smile',level=0){
  const uid='l'+artId++
  const g=(k,c,a)=>gradient(uid+k,c,a)
  const p=k=>'url(#'+uid+k+')'
  const ears=[-1,1].map((side,i)=>`<g transform="translate(145 122) scale(${side} 1)">
    <rect x="85" y="-17" width="27" height="55" rx="13" fill="${p('ear')}"/>
    <rect x="105" y="-7" width="8" height="34" rx="4" fill="#88efff"/>
    <path d="M57 73q22 12 34 ${i?-15:22}c15 ${i?-19:-8} 26 1 18 20Q83 129 52 104Z" fill="${p('violet')}"/>
  </g>`).join('')
  const eye=x=>mood==='happy'?`<path d="M${x-12} 134q12-23 24 0" stroke="#7bfff9" stroke-width="9" fill="none" stroke-linecap="round"/>`:
    `<rect x="${x-9}" y="107" width="18" height="${mood==='thinking'&&x>140?17:34}" rx="9" fill="${p('iris')}"/>`
  return `<svg class="lumi" viewBox="0 0 290 285" aria-hidden="true">
    <defs>
      ${g('shell',['#fff','#fff','#e1edff','#abbdf3'])}
      ${g('ear',['#a798ff','#6a56ed','#4634b1'])}
      ${g('iris',['#edffff','#7fffff','#4edff6'])}
      ${g('face',['#36456e','#1d2b50','#132044','#223462'])}
      ${g('violet',['#bfbaff','#8b80ff','#5445e8'])}
      ${g('body',['#adb9ea','#f7fcff','#fff','#c2d7fc'])}
      ${g('gold',['#fff7ac','#ffc853','#ff8a30'])}
    </defs>
    <g transform="rotate(-8 145 145)">
      <path d="M158 62Q157 41 182 29" stroke="#6552d8" stroke-width="8" fill="none"/>
      <circle cx="185" cy="25" r="15" fill="${p('gold')}"/><ellipse cx="182" cy="19" rx="7" ry="4" fill="#fff9cb"/>
      ${ears}
      <path d="M81 179C67 222 105 266 149 264S220 220 211 177Z" fill="${p('body')}" stroke="#fff" stroke-width="2"/>
      <path d="M90 227Q110 249 136 250T199 241Q181 267 146 267Q111 267 90 227" fill="${p('violet')}"/>
      <path d="M107 198Q144 221 183 198L176 219Q146 235 114 219Z" fill="#967aff" opacity=".55"/>
      <path d="M61 175C35 151 40 100 58 77S104 42 148 42 227 54 240 102 237 182 195 194 88 199 61 175Z" fill="${p('shell')}" stroke="white" stroke-width="2.3"/>
      <path d="M69 107Q81 79 125 78L164 78Q200 78 210 111T202 159Q184 177 132 175T69 151Q60 133 69 107Z" fill="#a0aee7" transform="translate(0 -5)"/>
      <path d="M69 107Q81 79 125 78L164 78Q200 78 210 111T202 159Q184 177 132 175T69 151Q60 133 69 107Z" fill="${p('face')}" stroke="#e7efff" stroke-width="2"/>
      <path d="M82 105q9-18 45-18" fill="none" stroke="#98bafb" stroke-width="5" stroke-linecap="round" opacity=".33"/>
      ${eye(103)}${eye(172)}
      <path d="${mood==='thinking'?'M131 145h12':'M127 142q10 11 20 0'}" stroke="#8afff6" stroke-width="5" stroke-linecap="round" fill="none"/>
      <ellipse cx="86" cy="144" rx="8" ry="4" fill="#ff8ea6"/><ellipse cx="191" cy="144" rx="8" ry="4" fill="#ff8ea6"/>
      <circle cx="144" cy="222" r="18" fill="${p('ear')}" stroke="white" stroke-width="3"/>
      ${sparkle(144,222,13,level?'#ffe885':'#fff')}
      ${Array.from({length:Math.min(3,Math.ceil(level/4))},(_,i)=>`<circle cx="${170+i*9}" cy="${221-4*i}" r="3.1" fill="#5e51ed"/>`).join('')}
    </g></svg>`
}

function cloud(x,y,s=1,c='white'){
  return `<path fill="${c}" transform="translate(${x} ${y}) scale(${s})" d="M-131 8q3-10 29-11 8-25 38-17 12-47 58-38 29 4 36 37 40-20 55 14 29-2 43 15Z"/>`
}
function scenery(){
  return `<svg class="horizon" viewBox="0 0 1550 800" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      ${gradient('mountains',['#a2ccea','#d4ecfa','#eef6ff'])}
      ${gradient('clouds',['#f9fdff','#e7f2ff'])}
    </defs>
    <g fill="#fff" opacity=".58">
      ${cloud(10,284,.86)}${cloud(1470,212,1.4)}${cloud(787,302,.52)}
      ${cloud(1255,312,.66)}${cloud(65,478,1.4)}${cloud(590,381,.8)}
      <path d="M803 95q150-10 280-29-192 38-280 29M540 280q88-5 166-17-113 22-166 17"/>
    </g>
    <g opacity=".66">
    <path d="M0 428 102 512 206 438 315 545 391 498 524 566 633 471 726 567 844 512 925 566 1100 423 1243 530 1324 428 1389 456 1490 335 1550 405V800H0Z" fill="url(#mountains)"/>
    <path d="m1410 430 80-95 60 70v25l-23-25-21 11-21-42-16 36-24-5Z M584 514l49-43 40 41-33-16-6 9-12-9Z M151 477l55-39 47 46-43-22-6 10-14-10Z" fill="#f4fbff"/>
    <path d="M0 504Q230 657 400 562T783 605Q1030 670 1280 525T1550 500V800H0Z" fill="#bee1ef"/>
    </g>
    <g fill="url(#clouds)"><path d="M0 557q92-19 142 76 98-52 176 27 134-84 208 22 64-37 145-14 95-90 217-38 120-96 225-8 87-53 133 14 103-92 197-71 43-57 107-51v286H0Z"/></g>
    <g opacity=".75">${cloud(42,605,1.15)}${cloud(1461,670,1.9)}${cloud(1034,577,.87)}${cloud(536,642,.85)}</g>
    <path d="M0 694q74-50 156 12 110-14 132 42 190-53 278-9 110-91 226-22 144-53 243 19 91-70 157-36 190-37 212 37 83-74 146-66v129H0Z" fill="#fafcff"/>
  </svg>`
}

function fir(x,y,s,type){
  const c=[['#29746b','#30ad85','#83df88'],['#235979','#368b96','#59bda2'],['#40478e','#6465be','#a594e5'],['#b65d45','#ff9349','#ffca59']][type]
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse rx="23" ry="6" fill="#162457" opacity=".16"/>
    <path d="M-4 0v-30h8V0" fill="#7b4954"/>
    ${[0,17,32].map((t,i)=>`<g transform="translate(0 ${-t}) scale(${1-i*.15})">
      <path d="M0-67-24-18Q-1-2 24-18Z" fill="${c[0]}"/>
      <path d="M0-67-24-18Q-14-10-3-11Z" fill="${c[1]}"/>
      <path d="M0-67-19-27-6-34Z" fill="${c[2]}"/>
    </g>`).join('')}</g>`
}
function landmark(kind,p){
  const cube=(x,y,w,c,face)=>`<g transform="translate(${x} ${y}) rotate(-6)">
    <path d="M0 0l${w*.32} -14h${w}l-16 14Z" fill="#fff6e5"/>
    <path d="M${w} 0l16-14v${w}l-16 14Z" fill="#5348a9"/>
    <rect width="${w}" height="${w}" fill="${p(c)}" rx="5"/>
    <text x="${w/2}" y="${w*.73}" font-family="Onest,sans-serif" font-size="${w*.61}" text-anchor="middle" font-weight="760" fill="#fff">${face}</text></g>`
  const stars=sparkle(94,61,13,'#ffcb4f')+sparkle(260,91,9)+sparkle(222,31,10,'#fff')
  const base=`<ellipse cx="180" cy="164" rx="80" ry="25" fill="#4853b6"/><ellipse cx="180" cy="155" rx="80" ry="25" fill="${p('pearl')}"/>`
  const lens=`<g transform="rotate(-12 178 91)">
    <path d="m208 122 39 41" stroke="#323c8a" stroke-width="25" stroke-linecap="round"/>
    <path d="m211 119 38 42" stroke="${p('orange')}" stroke-width="16" stroke-linecap="round"/>
    <circle cx="173" cy="87" r="57" fill="#41449e"/>
    <circle cx="171" cy="83" r="51" fill="#b6f9ff" stroke="${p('purple')}" stroke-width="9"/>
    <path d="M140 69Q149 49 174 49" fill="none" stroke="white" stroke-width="7" stroke-linecap="round"/>
    <path d="M158 73q0-11 14-11c21 0 19 18 6 23-6 3-6 5-6 10" stroke="#4b4998" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="172" cy="109" r="5.5" fill="#4b4998"/></g>`
  switch(kind){
    case 'tokens':return stars+cube(112,111,57,'purple','Я')+cube(174,111,57,'sky','01')+cube(143,55,57,'orange','А')
    case 'vectors':return base+stars+`<g stroke="#404187" stroke-linecap="round" stroke-width="5" fill="none">
      <path d="M173 40v101l-57 22m57-22 61 15"/><path d="M115 163l7-12m-7 12 14 4m44-128-6 9m6-9 6 9m54 107-7-11m7 11-11 5"/>
      <path d="M124 84l49 57 55-78m-55 78 35-34" stroke-dasharray="5 9" stroke="#6464ce"/></g>
      ${[[124,84,20,'orange'],[228,63,17,'purple'],[208,107,16,'sky'],[173,141,10,'purple']].map(([x,y,r,k])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${p(k)}" stroke="white" stroke-width="3"/>${sparkle(x-5,y-6,6)}`).join('')}`
    case 'attention':return stars+base+`<path d="M160 159l19-66 18 66Z" fill="#5354b7"/>
      <g transform="rotate(31 176 87)"><path d="M112 82q63 130 134 0" fill="${p('purple')}"/>
      <ellipse cx="179" cy="81" rx="68" ry="22" fill="#a7ddfc" stroke="#fff" stroke-width="6"/>
      <path d="M145 78l35-46 32 48m-32-48v55" stroke="#544e9d" stroke-width="4" fill="none"/>
      <circle cx="180" cy="32" r="11" fill="${p('orange')}"/><path d="M153 14q27-19 54 0m-41 6q14-8 28 0" stroke="#6456cf" stroke-width="5" fill="none" stroke-linecap="round"/></g>`
    case 'training':return base+stars+`<path d="M113 135l42-57 39 20 51-62m-24 1 24-1 1 26" fill="none" stroke="#ffaf46" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      ${[38,68,53,92].map((h,i)=>`<g transform="translate(${121+i*32} ${160-h})"><rect width="24" height="${h}" rx="6" fill="${p(i===3?'purple':'sky')}"/><ellipse cx="12" cy="3" rx="12" ry="5" fill="#efeaff"/></g>`).join('')}`
    case 'generation':return stars+`<g transform="rotate(-7 176 106)">
      <rect x="104" y="48" width="142" height="112" rx="25" fill="#454395"/><rect x="96" y="38" width="144" height="112" rx="25" fill="${p('purple')}"/>
      <path d="M121 66h91m-91 23h53m-53 23h26" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
      <path d="m167 118 4 19" stroke="#ffdf70" stroke-width="5"/>
      <path d="m229 59 24 20-68 72-26 8 5-25Z" fill="${p('sun')}"/><path d="m159 159 5-25 21 17Z" fill="#fff4cd"/><path d="m159 159 2-11 9 7Z" fill="#293766"/></g>`
    case 'errors':return stars+base+lens
    case 'library':return stars+`<path d="M105 83h150v83H105Z" fill="#514486"/>
      ${[104,144,184,224].map(x=>`<rect x="${x}" y="85" width="26" height="79" rx="5" fill="${p('pearl')}"/><rect x="${x-2}" y="87" width="30" height="10" fill="#ada5e3"/>`).join('')}
      <path d="M89 79l89-53 90 53v12H89Z" fill="#494694"/><path d="m85 78 93-58 93 58Z" fill="${p('purple')}"/>${sparkle(178,56,21,'#ffe694')}
      <path d="M96 157h164v9H96zm-9 10h182v10H87Z" fill="${p('pearl')}"/>`
    case 'agent':return stars+base+`<path d="M107 82l70 61 74-57M177 40v103" stroke="#634cb9" stroke-width="7" fill="none" stroke-dasharray="9 5"/>
      ${[[107,82,'sky'],[177,40,'orange'],[251,86,'purple']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="20" fill="${p(c)}" stroke="white" stroke-width="4"/>${sparkle(x,y,11)}`).join('')}
      <rect x="131" y="91" width="93" height="67" rx="24" fill="#fff"/><rect x="140" y="99" width="75" height="46" rx="18" fill="#293063"/><path d="M161 115v10m31-10v10" stroke="#78fbff" stroke-width="8" stroke-linecap="round"/>`
    case 'trip':return stars+`<ellipse cx="179" cy="168" rx="93" ry="22" fill="${p('sky')}"/>
      <path d="M181 133V28" stroke="#384583" stroke-width="6"/><path d="M184 28l42 12-42 13" fill="#ff6d46"/>
      <path d="M174 34l-65 86h65Z" fill="${p('pearl')}"/><path d="M188 54l56 66h-56Z" fill="${p('sun')}"/>
      <path d="m100 128 161 1-36 35q-44 15-100-2Z" fill="${p('purple')}"/><path d="M99 129h162" stroke="#ffbf53" stroke-width="9" stroke-linecap="round"/>
      <path d="M95 170q11 11 23 0t23 0 23 0m49 2q11 10 22 0t23 0" stroke="white" stroke-width="5" fill="none" stroke-linecap="round"/>`
    case 'senses':return stars+base+`<g stroke-linecap="round" stroke-linejoin="round">
      <path d="M88 98Q128 44 178 44t90 54q-40 54-90 54T88 98Z" fill="#3f4290"/>
      <path d="M100 98Q136 56 178 56t78 42q-36 42-78 42t-78-42Z" fill="${p('pearl')}"/>
      <circle cx="178" cy="98" r="37" fill="${p('sky')}"/><circle cx="178" cy="98" r="19" fill="#26305f"/><circle cx="190" cy="86" r="8" fill="#fff"/>
      <path d="M118 52 106 34m40 4-6-20m38 16V12m32 26 6-20m22 34 12-18" stroke="#3f4290" stroke-width="7" fill="none"/></g>`
    case 'safety':return stars+base+`<g stroke-linejoin="round">
      <path d="M178 20 248 45v43q0 52-70 82-70-30-70-82V45Z" fill="#3f4290"/>
      <path d="M178 30 239 52v36q0 45-61 72-61-27-61-72V52Z" fill="${p('orange')}" stroke="#fff" stroke-width="3"/>
      <path d="M178 30v130q-61-27-61-72V52Z" fill="#fff" opacity=".2"/>
      <path d="m148 93 22 23 41-48" stroke="#fff" stroke-width="15" stroke-linecap="round" fill="none"/></g>`
    case 'ask':return stars+base+`<g transform="rotate(-5 178 100)" stroke-linecap="round" stroke-linejoin="round">
      <path d="M106 84 178 32 250 84v64H106Z" fill="#3f4290"/>
      <rect x="124" y="26" width="108" height="98" rx="10" fill="${p('page')}"/>
      ${[[46,52],[65,38],[84,46]].map(([y,w])=>`<path d="m136 ${y} 5 6 10-12" stroke="#22a37c" stroke-width="5" fill="none"/><path d="M163 ${y+1}h${w}" stroke="#c79a86" stroke-width="6"/>`).join('')}
      <path d="M106 84 178 130 250 84v62q0 12-12 12H118q-12 0-12-12Z" fill="${p('sky')}"/>
      <path d="m112 152 50-32m82 32-50-32" stroke="#fff" stroke-width="4" fill="none" opacity=".55"/>
      <circle cx="178" cy="130" r="15" fill="${p('orange')}" stroke="#fff" stroke-width="3"/>${sparkle(178,130,9)}</g>`
  }
}
function island(kind){
  const n=['words','attention','training','agent','safety'].includes(kind)?1:['beacon','tokens','errors','trip','senses'].includes(kind)?2:0
  const prefix='a'+artId++
  const p=k=>'url(#'+prefix+k+')', g=(k,c,a)=>gradient(prefix+k,c,a)
  const hue=[['#bded83','#6ad594','#389889'],['#f1c1ff','#bb98f6','#7966b4'],['#ffe99e','#ffbf6d','#e48350']][n]
  const rock=[['#7087af','#475689','#283b69'],['#9289cf','#6354a7','#383679'],['#c2846c','#97606b','#614565']][n]
  const pine=(x,y,s,i)=>fir(x,y,s,n===1&&i===0?2:n===2&&i===0?3:i)
  const dirt=`M28 155Q35 139 69 137L101 122 155 120 175 113 214 117 246 127 277 130 294 139Q345 144 332 173L322 192 292 198 265 215 196 222 161 216 104 219 71 205 35 193 22 169Z`
  const coast=`<path d="M24 162 45 211 73 220 97 242 114 235 127 256 150 262 184 285 203 266 225 263 249 239 267 244 285 220 304 222 334 163Z" fill="${p('rock')}"/>
    <path d="M35 187 70 195 73 220 45 211ZM73 220 88 192 97 242ZM127 256 122 198 154 216 150 262 139 257ZM184 285 180 225 221 204 203 266ZM249 239 236 207 282 198 267 244ZM285 220 300 185 324 188 304 222Z" fill="${rock[2]}" opacity=".7"/>
    <path d="m97 242 10-37 7 30-9-3Zm53 20 4-40 23 15 7 48Zm53 4 20-48 15-4-13 49Zm64-22 15-46 3 22Z" fill="${rock[0]}" opacity=".7"/>
    <path d="${dirt}" fill="${hue[2]}" transform="translate(0 10)"/>
    <path d="${dirt}" fill="${p('soil')}" stroke="${hue[0]}" stroke-width="2"/>
    <path d="M37 170Q60 189 109 184T191 197 256 186 321 174Q317 195 262 199T149 205 73 199Z" fill="${hue[0]}" opacity=".65"/>
    <path d="M125 209Q137 197 180 195C242 191 260 167 191 156" stroke="${n===1?'#ffe2fc':'#fff0bb'}" stroke-width="15" fill="none"/>
    ${[[297,248,9],[81,255,6],[223,284,5],[35,221,4]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s/10})"><path d="m-9-5 11-6 10 7-4 14-11-2Z" fill="${rock[1]}"/><path d="M-9-5 2-11 12-4 0 0Z" fill="${rock[0]}"/></g>`).join('')}
    <ellipse cx="174" cy="167" rx="83" ry="21" fill="${rock[2]}" opacity=".23"/>
    ${pine(57,160,.73,1)}${pine(85,150,1.12,0)}${pine(110,156,.68,1)}
    ${pine(277,158,1.02,1)}${pine(250,145,.86,0)}${pine(301,175,.73,0)}`
  const dome=`<g>
    <path d="M122 112v49q53 27 111 0v-49Z" fill="${p('pearl')}"/>
    <path d="M131 113v48l8 3v-46M219 118v47l7-2v-49" fill="#9faee1"/>
    <path d="M117 106v13q55 31 121 0v-13Z" fill="#354886"/>
    <path d="M117 106C119 27 229 25 238 106Q181 138 117 106Z" fill="${p('sky')}" stroke="#4954ba" stroke-width="2"/>
    <path d="M122 89Q132 54 163 54Q138 64 134 95Z" fill="#e7fbff" opacity=".8"/>
    <path d="M149 118Q141 57 180 48Q210 63 209 118" fill="none" stroke="#394a9b" stroke-width="3"/>
    <path d="M177 48Q220 60 227 110L196 117Q202 68 177 48" fill="#283461"/>
    <path d="M117 106Q180 136 238 106" fill="none" stroke="#869dff" stroke-width="5"/>
    <path d="M157 174v-21a16 16 0 0 1 32 0v21" fill="#293d74"/><path d="M161 170v-16a12 12 0 0 1 24 0v16" fill="#ff9e51"/>
    <path d="M173 145v26" stroke="#d86b36" stroke-width="2"/><circle cx="178" cy="158" r="2" fill="white"/>
    <path d="M155 172h36l11 12h-58Z" fill="white"/><path d="M147 181h52M152 176h42" stroke="#728cc2" stroke-width="2.6"/>
    <ellipse cx="210" cy="151" rx="8" ry="11" fill="#42538b"/><ellipse cx="210" cy="151" rx="5" ry="7" fill="#61d7ff"/>
    <g transform="translate(197 90) rotate(-32)">
      <rect x="-9" y="-12" width="47" height="24" rx="7" fill="#3c4d89"/>
      <rect x="5" y="-16" width="66" height="32" rx="5" fill="${p('sun')}"/>
      <rect x="14" y="-17" width="8" height="34" rx="2" fill="#ffeaba"/>
      <rect x="61" y="-21" width="20" height="42" rx="7" fill="#405195"/>
      <ellipse cx="80" rx="11" ry="21" fill="#283978" stroke="#9daffa" stroke-width="3"/>
      <ellipse cx="80" rx="7" ry="15" fill="#46d9f4"/><path d="M77-1Q75-8 81-11" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>
    <path d="M111 133V57" stroke="#604580" stroke-width="4"/><path d="M111 58Q95 50 73 59L84 67 76 75Q93 68 111 75" fill="#ff6851"/>
    ${sparkle(102,34,10,'#ffc343')}${sparkle(202,28,7,'white')}
    </g>`
  const book=`<g transform="translate(0 6)">
    <path d="M83 114 171 135 268 106 276 151 185 178 169 178 80 151Z" fill="#4a368a"/>
    <path d="M84 106 173 119 268 99 282 142 181 172 166 172 75 144Z" fill="#7252d2"/>
    <path d="M84 125Q129 121 173 140Q209 116 264 115L270 142Q223 145 176 165 127 144 82 142Z" fill="#ffca84"/>
    <path d="M82 129Q132 129 175 157 216 133 268 127L266 110 84 111Z" fill="#fff5d5"/>
    <path d="M88 81Q134 79 174 113L176 160Q135 128 84 131Z" fill="${p('page')}"/>
    <path d="M174 113Q217 76 256 84L266 127Q219 126 176 160Z" fill="#fffce7"/>
    <path d="M174 113 176 159" stroke="#baa0a1" stroke-width="3"/>
    <path d="M101 98q35 0 59 19m-58-9q35 0 58 18m32-9q22-16 50-18m-49 27q18-14 51-17" stroke="#d8bbc1" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="m218 146 18-4 4 32-9-4-7 10Z" fill="#f44c6a"/>
    <g transform="rotate(-8 160 56)">
      <path d="M115 38q0-16 17-16h55q16 0 16 16v24q0 15-17 15h-25l-18 15 2-15h-12q-18 0-18-16Z" fill="#4f37b9"/>
      <path d="M115 34q0-16 17-16h55q16 0 16 16v24q0 15-17 15h-25l-18 15 2-15h-12q-18 0-18-16Z" fill="${p('purple')}" stroke="#e5dbff" stroke-width="2"/>
      ${[138,158,178].map(x=>`<circle cx="${x}" cy="46" r="6.4" fill="white"/>`).join('')}
    </g>
    <path d="M206 59q0-11 11-11h25q12 0 12 11v12q0 10-11 10l2 10-13-10h-15q-11 0-11-10Z" fill="#ffad33"/>
    ${sparkle(230,64,12)}${sparkle(101,50,11,'#ffe16e')}${sparkle(216,21,10)}
  </g>`
  const tower=`<g>
    <path d="M153 79 136 169Q178 188 219 169L202 79Z" fill="${p('pearl')}"/>
    <path d="m150 95-4 20q35 11 63 1l-4-22q-26 10-55 1m-8 40-4 22q37 15 79 0l-5-22q-33 11-70 0" fill="${p('orange')}"/>
    <path d="M189 84 201 176 219 169 202 82Z" fill="#8c4561" opacity=".18"/>
    <rect x="170" y="110" width="13" height="20" rx="6" fill="#294479"/>
    <path d="M165 177v-18a12 12 0 0 1 24 0v18" fill="#343f70"/>
    <path d="M135 77h84v10q-42 16-84 0Z" fill="#35406c"/>
    <rect x="151" y="43" width="52" height="35" fill="#ffdb4c" stroke="#4f4567" stroke-width="5"/>
    <path d="m144 46 33-28 34 28Z" fill="${p('orange')}"/><circle cx="177" cy="20" r="5" fill="#364277"/>
    <path d="M127 80h100m-88 0V63m76 17V63M139 66h12m51 0h13" stroke="#374779" stroke-width="4" stroke-linecap="round" fill="none"/>
    <g fill="#fff8b8" opacity=".93"><path d="M171 56 75 22l-5 39 101 1zM184 56l100-33 9 41-108-2z"/></g>
    ${sparkle(177,60,19)}
    <g stroke="#5a426b" stroke-width="2.5" fill="none">
      <path d="M114 156v-49l-24-28M114 107l14-27M239 160v-52l-9-20M239 108l21-25"/>
    </g>
    ${[[114,107,10],[90,79,7],[128,80,6],[239,108,8],[230,88,5],[260,83,7]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${p('purple')}" stroke="white" stroke-width="2"/>`).join('')}
  </g>`
  return `<svg class="island" viewBox="0 0 360 300" aria-hidden="true">
    <defs>
      ${g('soil',hue.slice(0,2))}${g('rock',rock)}${g('pearl',['#fff','#f2f4fd','#b1bde1'],'x2="1" y2="0"')}
      ${g('sky',['#8cceff','#5e90f7','#4261cf'])}${g('page',['#fffef2','#fff2c4','#f0b979'])}
      ${g('sun',['#ffed9c','#ffba41','#fa7141'],'x2="0" y2="1"')}${g('orange',['#ffb355','#ff7943','#dc493e'])}
      ${g('purple',['#b39aff','#8961fb','#6741d9'])}
    </defs>
    ${coast}
    ${landmark(kind,p)||[dome,book,tower][n]}
    ${pine(68,185,.58,0)}${pine(97,192,.41,1)}${pine(259,191,.62,0)}${pine(286,182,.4,1)}
    ${[[119,182],[130,186],[239,193],[227,201],[113,195],[248,185],[79,172],[298,184]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%2?3.2:4}" fill="${i%2?'#fff':'#ffe681'}"/>`).join('')}
  </svg>`
}
