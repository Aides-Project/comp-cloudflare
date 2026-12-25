import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import manifest from '../component/component.json' with {type:'json'}
import connector from '../component/connector/cloudflare.json' with {type:'json'}
import cases from './fixtures/contracts.json' with {type:'json'}

test('Existing token bindings and reviewed OAuth use one host-owned Cloudflare connector',()=>{
  assert.equal(manifest.id,'cloudflare')
  assert.deepEqual(manifest.connectors.map(({id,entry})=>[id,entry]),[['cloudflare','connector/cloudflare.json']])
  assert.deepEqual(connector.resources,[{id:'target',type:'resource'}])
  const reads=['zones','zone','dns']
  const other=['settings','certificates','traffic','security','workerstats','workers','versions',
    'deployments','pages','pagedeployments','buckets','usage','refresh','dnscreate','dnsupdate','dnsdelete','purge']
  const ops=new Map(connector.operations.map(op=>[op.id,op]))
  assert.deepEqual(new Set(ops.keys()),new Set(['status',...reads,...other]))
  assert.deepEqual(ops.get('status').execution,{adapter:'host',version:1,capability:'account',action:'status'})
  for(const id of reads) {
    const op=ops.get(id)
    assert.deepEqual(op.execution,{adapter:'host',version:1,capability:'service',action:'read',profile:{id:'cloudflare'}})
    assert.deepEqual(op.effects,['read','outbound'])
    assert.deepEqual(op.availability,id==='zone'?['agent','view','widget']:['agent','view'])
    assert.deepEqual(Object.keys(op.input.properties),id==='zone'?['resource']:['resource','cursor'])
  }
  for(const op of ops.values()) {
    if(op.id==='status') continue
    assert.deepEqual(op.execution.profile,{id:'cloudflare'})
    for(const field of ['items','summary']) assert.equal(op.output.properties[field].items.additionalProperties,false)
  }
})

test('A caller cannot supply an account, grant, credential or client configuration through any route',t=>{
  const cli=process.env.AIDES_COMPONENT_CLI
  const probes=[]
  for(const op of connector.operations){
    const sample=cases.find(c=>c.operation===op.id && c.expect==='accept' && c.output)
    assert(sample,op.id)
    for(const [key,value] of Object.entries({
      accountID:'b'.repeat(32), scopes:['dns.write'], method:'oauth', clientID:'c'.repeat(32),
      token:'synthetic', refresh_token:'synthetic', origin:'https://invalid.example', authorization:'synthetic'
    })){
      for(const field of ['input','output']){
        assert(!Object.hasOwn(op[field].properties,key),op.id+'/'+key)
        probes.push({...sample, [field]:{...sample[field],[key]:value},expect:'deny'})
      }
    }
  }
  if(!cli) return t.diagnostic('Set AIDES_COMPONENT_CLI to also run the generated contract cases.')
  const folder=mkdtempSync(join(tmpdir(),'cloudflare-cases-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  const fixture=join(folder,'cases.json')
  writeFileSync(fixture,JSON.stringify(probes))
  const result=JSON.parse(execFileSync(process.execPath,[cli,'test',join(import.meta.dirname,'../component'),fixture,'--json'],{encoding:'utf8'}))
  assert.equal(result.cases,probes.length)
  t.diagnostic('Denied '+probes.length+' input and output overrides.')
})
