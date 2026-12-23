// index.html picks the theme before the styles load, app.js picks it again from the same data.
// Both have to agree, otherwise a dark page starts with a white flash.
import {test,expect,press,stored,PROGRESS} from './setup.mjs'

const FIRST_VERSION='llmlab.theme'
// Name, saved data, expected theme. Without an expected theme the page follows the system.
const cases=[
  ['первый визит',{}],
  ['выбрана тёмная',{[PROGRESS]:'{"dark":true}'},'dark'],
  ['выбрана светлая',{[PROGRESS]:'{"dark":false}'},'light'],
  ['прогресс есть, выбора нет',{[PROGRESS]:'{"dark":null,"last":"intro"}'}],
  ['в первой версии тёмная',{[FIRST_VERSION]:'dark'},'dark'],
  ['в первой версии светлая',{[FIRST_VERSION]:'light'},'light'],
  ['новый выбор важнее первой версии',{[FIRST_VERSION]:'dark',[PROGRESS]:'{"dark":false}'},'light'],
  ['повреждённый прогресс',{[PROGRESS]:'{oops'}],
  ['повреждённый прогресс, в первой версии тёмная',{[FIRST_VERSION]:'dark',[PROGRESS]:'{oops'},'dark']
]
const theme=page=>page.evaluate(()=>document.documentElement.dataset.theme)
const look=page=>page.evaluate(()=>[document.documentElement.dataset.theme,getComputedStyle(document.body).backgroundColor])

for(const system of ['light','dark'])test.describe(`в системе ${system==='dark'?'тёмная':'светлая'} тема`,()=>{
  test.use({colorScheme:system})
  test('страница получает верную тему ещё до запуска скриптов',async({page})=>{
    // Hold the scripts back to see what the reader sees before they run.
    let held=Promise.resolve()
    await page.route('**/*.js',async route=>{
      await held
      await route.continue()
    })
    await page.goto('')
    for(const [name,saved,fixed] of cases){
      const expected=fixed||system
      await page.evaluate(saved=>{
        localStorage.clear()
        Object.assign(localStorage,saved)
      },saved)
      let release
      held=new Promise(done=>{release=done})
      await page.reload({waitUntil:'commit'})
      await page.waitForFunction(()=>document.body&&[...document.querySelectorAll('link[rel=stylesheet]')].every(link=>link.sheet))
      const early=await look(page)
      expect.soft(early[0],name).toBe(expected)
      release()
      await expect.soft(page.locator('#theme'),name).toHaveAttribute('title',expected==='dark'?'Светлая тема':'Тёмная тема')
      expect.soft(await look(page),name).toEqual(early)
    }
  })
})

test('тема следует за системой, пока её не выбрали кнопкой',async({page})=>{
  await page.goto('#words/1')
  await page.emulateMedia({colorScheme:'dark'})
  await expect.poll(()=>theme(page)).toBe('dark')
  await press(page,0)
  expect((await stored(page)).dark).toBe(null)
  await page.reload()
  expect(await theme(page)).toBe('dark')
})

test('выбор кнопкой переживает смену системной темы и сброс прогресса',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'})
  await page.goto('#words/1')
  await page.click('#theme')
  expect(await theme(page)).toBe('light')
  await page.reload()
  expect(await theme(page)).toBe('light')
  await page.click('#progress')
  await page.click('#erase')
  await page.click('#confirm')
  await expect(page.locator('.hero')).toBeVisible()
  await page.reload()
  expect(await theme(page)).toBe('light')
})

test('выбор темы переходит в другую вкладку',async({context})=>{
  const [a,b]=[await context.newPage(),await context.newPage()]
  await a.goto('#words/1')
  await b.goto('#theory')
  await a.click('#theme')
  await expect.poll(()=>theme(b)).toBe('dark')
  await b.click('#theme')
  expect(await theme(b)).toBe('light')
  await expect.poll(()=>theme(a)).toBe('light')
})
