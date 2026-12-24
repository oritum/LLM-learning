// Progress is a single record in localStorage, shared by every open tab.
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {test,expect,visit,press,stored,root} from './setup.mjs'

const open=(context,...addresses)=>Promise.all(addresses.map(async address=>{
  const page=await context.newPage()
  await page.goto(address)
  return page
}))
// The other tab hears about a save from an event, so give the event a moment to arrive.
const learns=(page,island,done)=>expect.poll(()=>page.evaluate(key=>state[key].done,island)).toEqual(done)

test('опыты из двух вкладок сохраняются вместе',async({context})=>{
  const [a,b]=await open(context,'#words/1','#beacon/1')
  await press(a,0)
  await learns(b,'words',[0])
  await press(b,'guess0')
  await press(b,'dock3')
  await learns(a,'beacon',[0])
  await press(a,1)
  const saved=await stored(a)
  expect(saved.words.done).toEqual([0])
  expect(saved.beacon.done).toEqual([0])
  expect(saved.beacon.trials[0].guess).toBe(0)
})

test('переход к опыту из вкладки с теорией не стирает прогресс',async({context})=>{
  const [a,b]=await open(context,'#words/1','#theory/words')
  await press(a,0)
  await learns(b,'words',[0])
  await b.click('.book-try')
  await expect(b.locator('.saved')).toBeVisible()
  expect((await stored(b)).words.done).toEqual([0])
})

test('сброс в одной вкладке не отменяется второй',async({context})=>{
  const [a,b]=await open(context,'#words/1','#beacon/1')
  await press(a,0)
  await learns(b,'words',[0])
  await a.click('#progress')
  await a.click('#erase')
  await a.click('#confirm')
  await learns(b,'words',[])
  await press(b,'guess0')
  await press(b,'dock3')
  const saved=await stored(b)
  expect(saved.words.done).toEqual([])
  expect(saved.beacon.done).toEqual([0])
})

test('прогресс подхватывается, даже если событие хранилища потерялось',async({context})=>{
  await context.addInitScript(()=>addEventListener('storage',event=>event.stopImmediatePropagation(),true))
  const [a,b]=await open(context,'#words/1','#beacon/1')
  await press(a,0)
  await b.evaluate(()=>dispatchEvent(new Event('focus')))
  await press(b,'guess0')
  expect((await stored(b)).words.done).toEqual([0])
})

test('один опыт в двух вкладках: вторая видит прохождение и хранит свои ответы',async({context})=>{
  const [a,b]=await open(context,'#words/2','#words/2')
  await press(b,'see1')
  await press(a,'see1')
  await press(a,'reply1')
  await expect(b.locator('.saved')).toBeVisible()
  await expect(b.locator('.lesson-after')).toBeVisible()
  await expect(b.locator('.workspace .feedback')).toHaveCount(0)
  await press(b,'reply0')
  expect((await stored(b)).words.done).toEqual([1])
})

test('открытия и веса маяка доходят до второй вкладки',async({context})=>{
  const [a,b]=await open(context,'#beacon/1','#library/1')
  await press(a,'guess1')
  for(const position of [0,1,2,3])await press(a,'dock'+position)
  await visit(a,'#beacon/4')
  const [left,right]=await a.locator('.workspace input').all()
  await left.fill('-1')
  await right.fill('1')
  await press(a,'connect')
  await press(a,'test')
  await learns(b,'beacon',[0,3])
  await press(b,'doc1')
  await press(b,'hour2')
  const saved=await stored(b)
  expect(saved.bonus.all).toBe(true)
  expect(saved.beacon.tuned).toEqual([-1,1])
  expect(saved.library.done).toEqual([0])
})

test('открытая карта показывает новый прогресс и остаётся на месте',async({context})=>{
  const [a,b]=await open(context,'#words/1','#map/1')
  await b.setViewportSize({width:390,height:500})
  await b.evaluate(()=>scrollTo(0,300))
  await press(a,0)
  await expect(b.locator('.destination.words')).toContainText('1/4')
  expect(await b.evaluate(()=>scrollY)).toBe(300)
})

test('с диска прогресс тоже переживает две вкладки',async({context})=>{
  const file=pathToFileURL(path.join(root,'index.html')).href
  const [a,b]=await open(context,file+'#words/1',file+'#beacon/1')
  await press(a,0)
  await learns(b,'words',[0])
  await press(b,'guess0')
  expect((await stored(b)).words.done).toEqual([0])
})

test('без доступа к хранилищу портал предупреждает и работает до перезагрузки',async({context})=>{
  await context.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}}))
  const [page]=await open(context,'#words/1')
  await expect(page.locator('#warning')).toBeVisible()
  await press(page,0)
  await page.evaluate(()=>dispatchEvent(new Event('focus')))
  await expect(page.locator('.saved')).toBeVisible()
})
