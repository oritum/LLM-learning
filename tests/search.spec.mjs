// Search in the textbook: word endings, synonyms and honest empty results.
import {test,expect,islands} from './setup.mjs'

async function find(page,query){
  await page.fill('.book-find input',query)
  return page.locator('.book-list li a').evaluateAll(links=>links.map(link=>link.getAttribute('href').replace('#theory/','').split('?')[0]))
}
const chapters=found=>found.map(place=>place.split('/')[0])

test.beforeEach(({page})=>page.goto('#theory'))

// Query and the sections that have to be among the results.
const known={
  'градиент':['training/1'],
  'обратное распространение':['training/1'],
  'экспонента':['attention/3'],
  'галлюцинация':['errors/1'],
  'дообучение':['training/4'],
  'промпт':['ask/1'],
  'few-shot':['ask/2'],
  'личные данные':['safety/1'],
  'prompt injection':['safety/2'],
  'дипфейк':['safety/3'],
  'плагиат':['safety/4'],
  'рассуждающие модели':['senses/1'],
  'изображение':['senses/2'],
  'расшифровка':['senses/3'],
  'выбрать модель':['senses/4'],
  'безопасности':['library/3','agent/1','trip/3'],
  'контекстное окно':['generation/4'],
  'нейросеть':['vectors','beacon','attention'],
  'сэмплирование':['generation/3'],
  'ChatGPT':['intro/3'],
  'MCP':['agent/1'],
  'срез знаний':['training/4'],
  'предвзятость':['errors/1'],
  'поддакивание':['errors/4'],
  'AI agent':['agent/1'],
  'fine-tuning':['training/4'],
  'vector search':['library/3']
}
test('поиск находит слова в любой форме и синонимы',async({page})=>{
  for(const [query,places] of Object.entries(known))
    expect.soft(await find(page,query),`«${query}»`).toEqual(expect.arrayContaining(places))
})

test('форма слова не меняет список глав',async({page})=>{
  const expected=chapters(await find(page,'токен'))
  expect(expected.length).toBeGreaterThan(1)
  for(const query of ['токены','токенов','Токену'])
    expect.soft(chapters(await find(page,query)),`«${query}»`).toEqual(expected)
})

test('похожие по буквам слова не мешают',async({page})=>{
  // «веса» is not «весь», and «чат-бот» is not part of «отвечать» and «обработка».
  expect.soft(chapters(await find(page,'веса'))).not.toContain('vectors')
  expect.soft(chapters(await find(page,'чат-бот'))).toEqual(['intro'])
})

test('поиск честно сообщает, что темы нет, и возвращает оглавление',async({page})=>{
  for(const query of ['блокчейн','авторское право','балет'])
    expect.soft(await find(page,query),`«${query}»`).toEqual([])
  await page.getByRole('button',{name:'Показать все главы'}).click()
  await expect(page.locator('.book-list li')).toHaveCount(islands.length)
})

test('у каждого выделенного термина есть определение, и ведёт оно в верный раздел',async({page})=>{
  const {terms,places}=await page.evaluate(()=>{
    const written=body=>body.flatMap(item=>typeof item==='string'?[item]:item.kind==='more'?written(item.body):[])
    const all=keys.flatMap(key=>theory[key].parts.flatMap(part=>[part.intro,...written(part.body)])).join(' ')
    return {terms:[...new Set(all.match(/<b>.*?<\/b>/g).map(term=>term.slice(3,-4)))],
      places:glossary.map(([name,,place])=>[name,place,!!theory[place.split('/')[0]]?.parts[place.split('/')[1]-1]])}
  })
  expect(places.filter(([,,exists])=>!exists)).toEqual([])
  expect(new Set(places.map(([name])=>name)).size).toBe(places.length)
  for(const term of terms){
    await page.fill('.book-find input',term)
    await expect.soft(page.locator('.book-term').first(),term).toBeVisible()
  }
  await page.fill('.book-find input','логит')
  await page.click('.book-term a')
  await expect(page.locator('.book-part h2').first()).toHaveText('Как у продолжений появляются шансы')
})

for(const [device,viewport] of [['компьютере',{width:1280,height:800}],['телефоне',{width:390,height:844}]])
  test(`на ${device} результат поиска открывается на найденном абзаце`,async({page})=>{
    await page.setViewportSize(viewport)
    // The first two are in the opening section, which otherwise starts from the top of the chapter.
    // The last one is inside a folded calculation, which has to open.
    for(const query of ['MCP','предвзятость','срез знаний','промпт','экспонента']){
      await page.goto('#theory')
      await find(page,query)
      await page.locator('.book-list li a').first().click()
      await expect.soft(page.locator('.book-part mark').first(),query).toBeInViewport()
    }
  })
