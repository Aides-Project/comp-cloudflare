import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import m from '../component/component.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}
import connector from '../component/connector/cloudflare.json' with {type:'json'}
import preview from './fixtures/preview.json' with {type:'json'}

const read=entry=>readFileSync(new URL('../component/'+entry.entry,import.meta.url),'utf8')
const controls=nodes=>nodes.flatMap(node=>[node,...controls(node.children??[])])

test('Native pages have complete English and Simplified Chinese labels and a matching connector',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort())
  for(const x of [...m.views,...m.widgets]) {
    assert.deepEqual(x.requires,['connector:cloudflare'])
    const p=JSON.parse(read(x))
    assert.equal(p.accessibility,p.title)
    for(const [,key] of read(x).matchAll(/@l10n:([\w.-]+)/g))assert(en[key] && zh[key],key)
  }
})
test('Widget projections have no changes or seven-day queries and identify scope and age',()=>{
  const sources=[]
  for(const widget of m.widgets) {
    const p=JSON.parse(read(widget))
    assert.deepEqual(p.actions,[])
    assert.equal(p.dataSources.length,1)
    const [{operation,input}]=p.dataSources
    sources.push(operation)
    if(['traffic','workerstats'].includes(operation))assert.equal(input.days,1)
    const fields=controls(p.layout).flatMap(n=>n.fields??[])
    for(const name of ['resource','source','asOf','status','retryAfter'])assert(fields.includes(name))
    assert(m.views.some(v=>v.id===p.target))
  }
  assert.deepEqual(sources.sort(),['certificates','traffic','traffic','workerstats','zone'])
})
test('Weekly summaries never use the first available day as a missing aggregate',()=>{
  for(const view of m.views.filter(x=>['traffic','workerstats'].includes(x.id))){
    const page=JSON.parse(read(view))
    const nodes=controls(page.layout)
    assert(!nodes.some(x=>x.type==='stat'))
    assert(nodes.some(x=>x.type==='result'&&x.action==='weekly'&&x.itemsKey==='summary'&&x.fields.includes('errors')))
  }
  const data=preview.traffic
  assert.equal(data.items.length,7)
  assert.equal(Date.parse(data.end)-Date.parse(data.start),7*86400000)
  for(const name of ['requests','errors','bytes'])assert.equal(data[name],data.items.reduce((n,item)=>n+item[name],0))
  assert(data.source.includes('Cloudflare') && data.sampling==='Synthetic')
})
test('Chat covers every interactive route and checks incomplete and unknown outcomes',()=>{
  const body=read(m.skills[0])
  for(const op of connector.operations.filter(x=>x.availability.includes('agent')))assert(body.includes(op.id),op.id)
  for(const word of ['Never repeat','partial','untrusted','retryAfter','approval','oldTTL'])assert(body.includes(word))
})

test('Each analytics widget preview is a single rolling day including zero errors',()=>{
  const sample=JSON.parse(readFileSync(new URL('./fixtures/widgets.json',import.meta.url)))
  for(const op of ['traffic','workerstats']){
    assert.equal(Date.parse(sample[op].end)-Date.parse(sample[op].start),86400000)
    assert.equal(sample[op].items.length,1)
    assert.equal(sample[op].items[0].requests,sample[op].requests)
  }
  assert.equal(sample.workerstats.errors,0)
})

test('Connection guidance is visible before binding and distinguishes OAuth reads from token changes',()=>{
  const [connection]=m.connectors
  const key='connector.'+connection.id+'.description'
  assert.equal(connection.description,en[key])
  for (const language of [en,zh]) {
    assert.match(language[key],/OAuth/)
    assert.match(language[key],/restricted API token|受限 API 令牌/)
    assert.match(language['access.oauth'],/Account Settings Read/)
    assert.match(language['access.oauth'],/Zone Read/)
    assert.match(language['access.oauth'],/DNS Read (is optional|为可选)/)
    assert.match(language['access.token'],/Zone Read.*DNS Read/)
    assert.doesNotMatch(language['access.token'],/Account Settings Read/)
    assert.match(language['access.dns'],/OAuth (is read-only|仅限读取)/)
    assert.match(language['access.purge'],/OAuth (cannot|无法)/)
    assert.match(language.credentials,/local credentials|本地凭据/)
    assert.match(language.error,/Aides.*Cloudflare/)
  }
  for (const [id,keys] of Object.entries({
    account:['credentials','access.token','access.oauth'], records:['access.dns'], cache:['access.purge'],
    traffic:['access.traffic'], workerstats:['access.workerstats']
  })) {
    const page=JSON.parse(read(m.views.find(v=>v.id===id)))
    const nodes=controls(page.layout)
    const firstAction=nodes.findIndex(n=>n.type==='button')
    for (const key of keys) {
      const index=nodes.findIndex(n=>n.type==='text' && n.text==='@l10n:'+key)
      assert(index>=0 && index<firstAction,id+'/'+key)
    }
  }
})

test('Host status labels cover the exact local and remote enums in both languages',()=>{
  const expected=new Set(connector.operations.flatMap(op=>op.output.properties.status.enum).map(s=>'ui.status.'+s))
  for (const copy of [en,zh]) {
    assert.deepEqual(new Set(Object.keys(copy).filter(key=>key.startsWith('ui.status.'))),expected)
    for (const key of expected) {
      assert(copy[key].trim())
      assert.notEqual(en[key],zh[key])
    }
  }
  assert.match(en['ui.status.connected'],/Credential/)
  assert.match(zh['ui.status.connected'],/本地凭据/)
  assert.notEqual(en['ui.status.accepted'],en['ui.status.verified'])
  assert.notEqual(zh['ui.status.accepted'],zh['ui.status.verified'])
})
