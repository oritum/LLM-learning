// A printed chapter: text, figures, the answer and source addresses, without menus and buttons.
import {test,expect,PROGRESS} from './setup.mjs'

const onPaper=['.book-page h1','.book-lead','.book-table table','.book-chain .icon','.book-recall details p','.book-references a']
const onScreenOnly=['header','.skip','.book-strip','.book-outline','.book-sections','.book-try','.book-pager','.book-preview']

for(const [name,dark] of [['светлой',false],['тёмной',true]])test.describe(`из ${name} темы`,()=>{
  test.use({saved:{[PROGRESS]:{dark}}})
  test('глава печатается целиком и тёмным по белому',async({page})=>{
    await page.goto('#theory/attention')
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
