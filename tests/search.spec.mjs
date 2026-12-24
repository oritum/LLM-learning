// Search in the textbook: word endings, synonyms and honest empty results.
import {test,expect,islands} from './setup.mjs'

async function find(page,query){
  await page.fill('.book-find input',query)
  return page.locator('.book-list li a').evaluateAll(links=>links.map(link=>link.getAttribute('href').replace('#theory/','')))
}
const chapters=found=>found.map(place=>place.split('/')[0])

test.beforeEach(({page})=>page.goto('#theory'))

// Query and the sections that have to be among the results.
const known={
  'градиент':['training/1'],
  'галлюцинация':['errors/1'],
  'дообучение':['training/4'],
  'промпт':['words/2','generation/4','agent/2'],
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
