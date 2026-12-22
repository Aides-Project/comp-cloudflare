import test from 'node:test'
import assert from 'node:assert/strict'
import connector from '../component/connector/cloudflare.json' with {type:'json'}
import dns from '../component/views/records.json' with {type:'json'}
import cache from '../component/views/cache.json' with {type:'json'}

test('All changes use explicit targets and interactive approvals',()=>{
  const writes=connector.operations.filter(x=>!x.effects.includes('read'))
  assert.deepEqual(writes.map(x=>x.id),['dnscreate','dnsupdate','dnsdelete','purge'])
  for(const op of writes){
    assert.deepEqual(op.availability,['agent','view'])
    assert.deepEqual(new Set(op.input.required),new Set(Object.keys(op.input.properties)))
    assert(op.input.required.includes('resource'))
    assert.deepEqual(op.effects,[op.execution.action,'outbound'])
  }
})

test('Selected identity and prior values never come from the editable draft',()=>{
  const actions=Object.fromEntries(dns.actions.map(a=>[a.id,a.input]))
  const old={id:'$row.id',version:'$row.version',resource:'$data.dns.resource',oldName:'$row.name',
    oldContent:'$row.content',oldTTL:'$row.ttl',oldProxied:'$row.proxied',oldType:'$row.type'}
  assert.deepEqual(actions.dnsdelete,old)
  assert.deepEqual(actions.dnsupdate,{...old,type:'$row.type',name:'$state.editname',
    content:'$state.editcontent',ttl:'$state.editttl',proxied:'$state.editproxied'})
  assert.equal(actions.dnscreate.resource,old.resource)
  assert(!JSON.stringify(actions.dnscreate).includes('$row.'))
})

test('Every purge action submits precisely its advertised prefix of URLs',()=>{
  assert.equal(cache.actions.length,10)
  for(const [i,action] of cache.actions.entries()) {
    assert.equal(action.operation,'purge')
    assert.equal(action.id,'purge'+(i+1))
    assert.deepEqual(action.input,{resource:'$data.zone.resource',count:i+1,
      urls:Array.from({length:i+1},(_,n)=>'$state.url'+(n+1))})
  }
})
