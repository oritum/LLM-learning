// Shared setup. Every worker serves the site on a free port of its own,
// and an error on the page fails the test, whatever that test was checking.
import {test as base,expect} from '@playwright/test'
import http from 'node:http'
import path from 'node:path'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

export {expect}
export const root=fileURLToPath(new URL('../',import.meta.url))
export const PROGRESS='llmlab.progress.2'
// In map order. screens.spec.mjs compares the list with the app, so a new island cannot be missed.
export const islands=['intro','words','tokens','vectors','beacon','attention','training','generation','errors','library','agent','trip','ask','safety','senses']

const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'}
function serve(){
  const server=http.createServer(async(request,response)=>{
    const {pathname}=new URL(request.url,'http://localhost')
    const file=path.join(root,decodeURIComponent(pathname),pathname.endsWith('/')?'index.html':'')
    try{
      if(!file.startsWith(root))throw new Error('outside the site')
      const body=await readFile(file)
      response.writeHead(200,{'content-type':`${types[path.extname(file)]||'application/octet-stream'}; charset=utf-8`})
      response.end(body)
    }catch{
      response.writeHead(404).end()
    }
  })
  return new Promise(done=>server.listen(0,'127.0.0.1',()=>done(server)))
}

export const test=base.extend({
  site:[async({},use)=>{
    const server=await serve()
    await use(`http://127.0.0.1:${server.address().port}/`)
    server.closeAllConnections()
    server.close()
  },{scope:'worker'}],
  baseURL:async({site},use)=>use(site),

  // What localStorage holds before the test. A reload keeps everything the page saved since.
  saved:[{},{option:true}],
  storageState:async({site,saved},use)=>{
    const localStorage=Object.entries(saved).map(([name,value])=>({name,value:JSON.stringify(value)}))
    await use({cookies:[],origins:[{origin:new URL(site).origin,localStorage}]})
  },

  context:async({context},use)=>{
    const errors=[]
    const note=(page,text)=>errors.push(`${page?new URL(page.url()).hash:''} ${text}`.trim())
    context.on('weberror',event=>note(event.page(),event.error().message))
    context.on('console',message=>{
      if(['error','warning'].includes(message.type()))note(message.page(),message.text())
    })
    context.on('requestfailed',request=>{
      const reason=request.failure().errorText
      // Leaving a page cancels what it was still loading.
      if(reason!=='net::ERR_ABORTED')note(null,`${request.url()} ${reason}`)
    })
    await use(context)
    expect(errors,'ошибки на странице').toEqual([])
  }
})

// Move inside the running app. It draws on hashchange before this listener gets its turn.
export const visit=(page,route)=>page.evaluate(route=>new Promise(done=>{
  if(location.hash===route)return done()
  addEventListener('hashchange',()=>done(),{once:true})
  location.hash=route
}),route)

export const press=(page,id)=>page.click(`.workspace [data-do="${id}"]`)
export const stored=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PROGRESS)
