'use strict'

// Illustrations of the textbook. A block in theory.js names the kind and gives the data.
const figure=(()=>{
  const draw=(width,height,about,body)=>`<svg class="book-draw" viewBox="0 0 ${width} ${height}" role="img" aria-label="${about}">${body}</svg>`
  const text=(x,y,content,anchor='middle',kind='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${kind}">${content}</text>`
  const line=(x1,y1,x2,y2,kind='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${kind}"/>`

  const chain=({items})=>`<ol class="book-chain">${items.map((t,i)=>`<li>${i?icon('arrow',16):''}<span>${t}</span></li>`).join('')}</ol>`
  const bars=({items})=>items.map(([label,value,total])=>`<div class="book-bar"><b>${label}</b>
    <span><i style="width:${100*value/total}%"></i></span>
    <strong>${value.toLocaleString('ru')}${total===100?' %':' из '+total}</strong></div>`).join('')
  function table({caption,rows}){
    const [head,...data]=rows
    return `<table aria-label="${caption}"><thead><tr>${head.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
      <tbody>${data.map(([label,...rest])=>`<tr><th scope="row">${label}</th>${rest.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  }

  // Three by three cells, like the map of tastes on the island. A point is [name, column, row, place of the name].
  function map({across,up,points,paths}){
    const x=column=>95+(column-1)*96,y=row=>169-(row-1)*66
    const cells=[1,2,3].flatMap(row=>[1,2,3].map(column=>`<rect x="${x(column)-46}" y="${y(row)-31}" width="92" height="62" rx="9"/>`)).join('')
    const at=name=>points.find(point=>point[0]===name)
    return draw(340,246,`${across} по горизонтали, ${up.toLowerCase()} по вертикали. ${points.map(([name,a,b])=>`${name} [${a}, ${b}]`).join(', ')}.${paths.map(([from,to,length])=>` ${from} — ${to}: ${length}.`).join('')}`,
      cells+
      [1,2,3].map(n=>text(x(n),217,n,'middle','soft')+text(38,y(n)+4,n,'middle','soft')).join('')+
      text(191,238,across+' →')+`<g transform="rotate(-90 14 103)">${text(14,107,up+' →')}</g>`+
      paths.map(([from,to,length])=>{
        const [,a,b]=at(from),[,c,d]=at(to),middle=[(x(a)+x(c))/2,(y(b)+y(d))/2]
        return line(x(a),y(b),x(c),y(d),'dash')+text(middle[0]+9,middle[1]-8,length,'start','halo')
      }).join('')+
      points.map(([name,a,b,[right,down]=[0,23]])=>`<circle cx="${x(a)}" cy="${y(b)}" r="6"/>`+text(x(a)+right,y(b)+down,name,'middle','name')).join(''))
  }

  // Columns of nodes [value, name, active] joined by links [column, from, to, label].
  function net({about,columns,links}){
    const x=column=>56+column*144,y=(column,i)=>columns[column].length>1?26+i*100:76
    return draw(400,174,about,
      links.map(([c,from,to])=>line(x(c),y(c,from),x(c+1),y(c+1,to),columns[c][from][2]?'on':'')).join('')+
      // Close to the source the labels of crossing links stay apart.
      links.map(([c,from,to,label])=>{
        const a=x(c)+.36*(x(c+1)-x(c)),b=y(c,from)+.36*(y(c+1,to)-y(c,from)),wide=label.length*8+4
        return `<rect x="${a-wide/2}" y="${b-10}" width="${wide}" height="20" rx="6"/>`+text(a,b+4.5,label,'middle','name')
      }).join('')+
      columns.map((nodes,c)=>nodes.map(([value,name,on],i)=>`<circle class="node${on?' on':''}" cx="${x(c)}" cy="${y(c,i)}" r="21"/>`+
        text(x(c),y(c,i)+5,value,'middle','value')+text(x(c),y(c,i)+38,name,'middle','name')).join('')).join(''))
  }

  // One line tells the story, the other gives the context. Both are named where they end.
  function curve({about,across,up,top,lines,stop}){
    const steps=lines[0][1].length-1,x=n=>42+n*216/steps,y=value=>176-value*146/top
    return draw(350,222,about,
      [0,top/2,top].map(value=>line(42,y(value),258,y(value))+text(35,y(value)+4,value.toLocaleString('ru'),'end','soft')).join('')+
      [0,steps/2,steps].map(n=>text(x(n),195,n,'middle','soft')).join('')+
      text(150,215,across)+text(4,14,up,'start')+
      line(x(stop[0]),22,x(stop[0]),176,'dash')+text(x(stop[0])+7,33,stop[1],'start','halo')+
      lines.map(([name,values],i)=>`<polyline class="${i?'aside':'main'}" points="${values.map((value,n)=>`${x(n).toFixed(1)},${y(value).toFixed(1)}`).join(' ')}"/>`+
        text(265,y(values.at(-1))+4,name,'start','name')).join('')+
      `<circle cx="${x(stop[0])}" cy="${y(lines[0][1][stop[0]])}" r="5"/>`)
  }

  // The same picture in cells of different size. A cell takes the average of the points it covers.
  function photo({rows,views}){
    const size=rows.length
    return `<div class="book-photos">${views.map(([side,name])=>{
      const cell=size/side
      const shades=Array.from({length:side*side},(_,i)=>{
        const left=i%side*cell,up=Math.floor(i/side)*cell
        const filled=rows.slice(up,up+cell).join('|').split('|').map(row=>[...row.slice(left,left+cell)].filter(point=>point==='#').length).reduce((a,b)=>a+b,0)
        return `<rect x="${left}" y="${up}" width="${cell}" height="${cell}" fill-opacity="${(filled/cell**2).toFixed(2)}"/>`
      }).join('')
      return `<div>${draw(size,size,`${name}, клеток ${side} на ${side}`,`<g shape-rendering="crispEdges">${shades}</g>`)}<b>${name}</b><small>Клеток ${side} × ${side}</small></div>`
    }).join('')}</div>`
  }

  const kinds={chain,bars,table,map,net,curve,photo}
  return block=>`<figure class="book-${block.kind}"><figcaption>${block.caption}</figcaption>${kinds[block.kind](block)}</figure>`
})()
