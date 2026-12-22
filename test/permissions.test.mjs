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
