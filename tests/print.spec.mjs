// A printed chapter: text, figures, the answer and source addresses, without menus and buttons.
import {test,expect,visit,islands,PROGRESS} from './setup.mjs'

const onPaper=['.book-page h1','.book-lead','.book-table table','.book-chain .icon','.book-more p','.book-more table','.book-short li','.book-recall details p','.book-chat blockquote','.book-references a']
const onScreenOnly=['header','.skip','.book-strip','.book-outline','.book-sections','.book-try','.book-pager','.book-preview']

for(const [name,dark] of [['светлой',false],['тёмной',true]])test.describe(`из ${name} темы`,()=>{
  test.use({saved:{[PROGRESS]:{dark}}})
  test('глава печатается целиком и тёмным по белому',async({page})=>{
    await page.goto('#theory/attention')
    await expect(page.locator('.book-more p').first()).toBeHidden()
    await expect(page.locator('.book-recall details p')).toBeHidden()
    await page.emulateMedia({media:'print'})
    for(const part of onPaper)await expect(page.locator(part).first(),part).toBeVisible()
    for(const part of onScreenOnly)await expect(page.locator(part).first(),part).toBeHidden()
    const [ink,address]=await page.evaluate(()=>[
      getComputedStyle(document.querySelector('.book-part p')).color.match(/\d+/g).slice(0,3).map(Number),
      getComputedStyle(document.querySelector('.book-references a'),'::after').content
    ])
    expect(Math.max(...ink),'яркость текста').toBeLessThan(128)
    expect(address).toContain('https://')
  })
})

test('таблицы не выделяют цветом неудачный результат как удачный',async({page})=>{
  await page.goto('#theory/training')
  const colors=await page.locator('.book-table tbody td').evaluateAll(cells=>[...new Set(cells.map(cell=>getComputedStyle(cell).color))])
  expect(colors).toHaveLength(1)
})

test('рисунки построены и описаны словами',async({page})=>{
  await page.goto('#theory')
  for(const key of islands){
    await visit(page,'#theory/'+key)
    const faults=await page.locator('.book-page figure').evaluateAll(figures=>figures.filter(figure=>
      /NaN|undefined/.test(figure.innerHTML)||!figure.querySelector('figcaption').textContent||
      [...figure.querySelectorAll('.book-draw')].some(drawing=>!drawing.getAttribute('aria-label'))).map(figure=>figure.outerHTML.slice(0,200)))
    expect.soft(faults,key).toEqual([])
  }
})

test('в конце каждой главы есть выводы ко всем разделам и проба для чата',async({page})=>{
  await page.goto('#theory')
  for(const key of islands){
    await visit(page,'#theory/'+key)
    await expect.soft(page.locator('.book-short li'),key).toHaveCount(await page.locator('.book-part').count())
    await expect.soft(page.locator('.book-chat blockquote').first(),key).toBeVisible()
  }
})
