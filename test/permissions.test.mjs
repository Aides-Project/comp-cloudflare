import test from 'node:test'
import assert from 'node:assert/strict'
import connector from '../component/connector/cloudflare.json' with {type:'json'}
import cases from './fixtures/contracts.json' with {type:'json'}

test('One fixed account declaration, one selector slot and no script or unscoped API routes',()=>{
  assert.deepEqual(connector.connections,[{id:'cloudflare',origin:'https://api.cloudflare.com'}])
  for(const op of connector.operations) {
    assert.equal(op.connection,'cloudflare')
    assert.equal(op.execution.adapter,'host')
    assert.equal(op.execution.version,1)
    assert(!op.availability.includes('script'))
    assert.equal(op.input.additionalProperties,false)
    assert.equal(op.output.additionalProperties,false)
    assert(cases.some(c=>c.operation===op.id && c.expect==='accept'))
    assert(cases.some(c=>c.operation===op.id && c.expect==='deny'))
    if(op.id==='status') {
      assert.deepEqual(op.effects,['read'])
      assert.deepEqual(op.input.properties,{})
      continue
    }
    assert.equal(op.execution.profile.id,'cloudflare')
    assert.deepEqual(op.resources,['target'])
    assert.equal(op.input.properties.resource.format,'resource')
    assert(op.effects.includes('outbound'))
  }
})

test('Every supported read has a native route. Screens never submit changes on load',async()=>{
  const {default:m}=await import('../component/component.json',{with:{type:'json'}})
  const pages=await Promise.all(m.views.map(async v=>(await import('../component/'+v.entry,{with:{type:'json'}})).default))
  const seen=new Set()
  for(const p of pages){
    assert.equal(p.presentationVersion,4)
    for(const source of p.dataSources) {
      const op=connector.operations.find(x=>x.id===source.operation)
      assert(op.effects.every(effect=>['read','outbound'].includes(effect)))
    }
    for(const ref of [...p.dataSources,...p.actions]) seen.add(ref.operation)
  }
  assert.deepEqual(seen,new Set(connector.operations.filter(x=>x.availability.includes('view')).map(x=>x.id)))
})
test('Background authorization is independent from interactive analytics',()=>{
  const jobs=connector.operations.filter(x=>x.availability.includes('automation'))
  assert.equal(jobs.length,1)
  const [op]=jobs
  assert.equal(op.execution.capability,'sync')
  assert.deepEqual(op.availability,['automation'])
  assert.deepEqual(op.effects,['read','outbound'])
  assert.deepEqual(op.input.required,['resource'])
})
