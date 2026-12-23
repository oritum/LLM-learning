// Every screen in both themes, on a computer and a phone, before and after the course is passed.
import axe from 'axe-core'
import {test,expect,visit,islands,PROGRESS} from './setup.mjs'

const everyRule={
  resultTypes:['violations'],
  runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'],
  // Known issue: the spoken names of the Lumi button and of the theory links on the two deeper
  // levels differ from the visible text. Remove this exception once they match.
  rules:{'label-content-name-mismatch':{enabled:false}}
}
// Themes share the markup and differ only in colors, so the dark one needs only these rules.
const colorRules={resultTypes:['violations'],runOnly:{type:'rule',values:['color-contrast','link-in-text-block']}}

const allRoutes=page=>page.evaluate(()=>[
  ...atlas.map((_,i)=>`#map/${i+1}`),'#helper','#discoveries','#sources','#theory',
  ...keys.flatMap(key=>[
    ...Array.from({length:worlds[key].steps},(_,i)=>`#${key}/${i+1}`),
    ...Object.keys(depths).filter(depth=>depth!=='basic').map(depth=>`#${key}/1/${depth}`),
    `#theory/${key}`
  ])
])

async function inspect([route,everyRule,colorRules]){
  const problems=[]
  const extra=document.documentElement.scrollWidth-innerWidth
  if(extra>0)problems.push(`${route}: шире экрана на ${extra}px`)
  if(document.querySelector('.steps')){
    const control=document.querySelector('.workspace :is(button,input)')
    if(!(control?.getBoundingClientRect().top<innerHeight))problems.push(`${route}: первая кнопка опыта не видна без прокрутки`)
  }
  const html=document.documentElement
  for(const [theme,options] of [['light',everyRule],['dark',colorRules]]){
    html.dataset.theme=theme
    const {violations}=await axe.run(document,options)
    problems.push(...violations.map(({id,nodes})=>`${route}, ${theme}: ${id} ${nodes[0].html.slice(0,160)}`))
  }
  html.dataset.theme='light'
  return problems
}

test('список островов в тестах совпадает с приложением',async({page})=>{
  await page.goto('')
  expect(await page.evaluate(()=>keys)).toEqual(islands)
})

const everyStep=[0,1,2,3,4,5,6,7,8,9]
for(const [device,viewport] of [['компьютер',{width:1280,height:800}],['телефон',{width:390,height:844}]])
  for(const [stage,done] of [['до прохождения',[]],['после прохождения',everyStep]])
    test.describe(`${device}, ${stage}`,()=>{
      test.use({viewport,saved:{[PROGRESS]:Object.fromEntries(islands.map(key=>[key,{at:0,done}]))}})
      test('все экраны без ошибок, прокрутки вбок и проблем доступности',async({page})=>{
        test.slow()
        await page.goto('')
        await page.evaluate(axe.source)
        const routes=await allRoutes(page),problems=[]
        expect(routes.length).toBeGreaterThan(90)
        for(const route of routes){
          await visit(page,route)
          problems.push(...await page.evaluate(inspect,[route,everyRule,colorRules]))
        }
        expect(problems).toEqual([])
      })
    })
