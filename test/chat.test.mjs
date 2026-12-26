import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import manifest from '../component/component.json' with {type:'json'}
import connector from '../component/connector/cloudflare.json' with {type:'json'}
import traffic from '../component/views/traffic.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}
import cases from './fixtures/contracts-chat.json' with {type:'json'}

const [chart] = traffic.chat
const [day, week, empty, restricted] = cases

test('Only the zone traffic read contributes to Chat, with no write or refresh action', () => {
  const pages = [...manifest.views, ...manifest.widgets].filter(({entry}) =>
    JSON.parse(readFileSync(new URL('../component/' + entry, import.meta.url))).chat)
  assert.deepEqual(pages.map(page => page.entry), ['views/traffic.json'])
  assert.deepEqual(pages[0].requires, ['connector:cloudflare'])
  assert.deepEqual(traffic.chat, [{
    mode:'summary', connector:'cloudflare', operation:'traffic', layout:'chart',
    fields:['zone','status','start','end','timezone','source','asOf','sampling',
      'items.date','items.requests','items.status']
  }])
  const op = connector.operations.find(op => op.id === chart.operation)
  assert.equal(op.execution.action, 'read')
  assert.deepEqual(op.effects, ['read','outbound'])
  assert.deepEqual(op.resources, ['target'])
  assert.deepEqual(Object.keys(op.input.properties), ['resource','days'])
  assert.equal(op.input.properties.resource.format, 'resource')
  assert.deepEqual(op.input.properties.days.enum, [1,7])
  assert(cases.every(c => c.connector === chart.connector && c.operation === chart.operation && c.caller === 'agent'))
})

test('The authorized interval distinguishes a missing count from a measured zero', () => {
  for (const {input, output} of [day, week, empty]) {
    assert.equal(output.zone, 'stats.example')
    assert.equal(output.timezone, 'UTC')
    const start = Date.parse(output.start)
    assert.equal(Date.parse(output.end) - start, input.days * 86400000)
    assert.equal(output.items.length, input.days)
    output.items.forEach((item, i) => assert.equal(Date.parse(item.date), start + i * 86400000))
  }
  assert.equal(day.output.items[0].requests, 42)
  assert.equal(week.output.requests, undefined)
  assert.deepEqual(week.output.items.map(item => item.requests ?? item.status),
    [1,'empty',0,'unavailable',11,17,42])
  assert.equal(empty.output.items[0].requests, undefined)
  assert.equal(restricted.output.zone, undefined)
  assert.deepEqual(restricted.output.items, [])
})

test('Source attribution, missing intervals and field labels are bilingual', () => {
  const credit = traffic.layout.find(node => node.text === '@l10n:traffic.credit')
  for (const lang of [en, zh]) {
    for (const ref of [traffic.title, traffic.emptyState, traffic.errorState, credit.text])
      assert(lang[ref.slice(6)]?.trim(), ref)
    for (const field of chart.fields) assert(lang['field.' + field.split('.').at(-1)]?.trim(), field)
    for (const {output} of [day, week, empty, restricted]) assert(lang['ui.status.' + output.status])
    assert.match(lang['traffic.credit'], /Cloudflare.*24.*0/)
  }
})

test('Only host-classified gaps receive localized status labels. Older rows may omit status', () => {
  const op = connector.operations.find(op => op.id === chart.operation)
  const item = op.output.properties.items.items
  assert(!item.required.includes('status'))
  assert.deepEqual(item.properties.status.enum, ['empty','restricted','unavailable','rateLimited'])
  for (const code of item.properties.status.enum) {
    const key = 'ui.status.' + code
    assert(en[key] && zh[key] && en[key] !== zh[key])
  }
})

test('Package validation blocks forged traffic cards and earlier hosts', t => {
  const cli = process.env.AIDES_COMPONENT_CLI || '.aides-tools/cli/index.mts'
  const base = mkdtempSync(join(tmpdir(), 'traffic-card-'))
  t.after(() => rmSync(base, {recursive:true, force:true}))
  const root = join(base, 'component')
  cpSync(new URL('../component', import.meta.url), root, {recursive:true})
  const inspect = ok => {
    const run = spawnSync(process.execPath, [cli,'inspect',root,'--json'], {encoding:'utf8'})
    assert.equal(run.status, ok ? 0 : 1, run.stderr)
    return JSON.parse(ok ? run.stdout : run.stderr)
  }
  const valid = inspect(true)
  assert.deepEqual(valid.chatPages, ['views/traffic.json'])
  assert.equal(valid.hostRequirements.chatSummary, 1)
  const view = join(root, valid.chatPages[0])
  for (const [override, code] of [
    [{fields:['resource']}, 'chat'],
    [{fields:['items.resource']}, 'chat'],
    [{fields:['items.token']}, 'chat'],
    [{operation:'refresh'}, 'dependency'],
    [{action:'purge'}, 'dependency'],
    [{action:'dnsupdate'}, 'dependency'],
    [{autoRun:true}, 'unknownField']
  ]) {
    writeFileSync(view, JSON.stringify({...traffic, chat:[{...chart,...override}]}))
    const error = inspect(false)
    assert.match(error.field, /views\/traffic\.json.*chat/)
    assert.equal(error.code, code)
  }
  writeFileSync(view, JSON.stringify(traffic))
  writeFileSync(join(root,'component.json'), JSON.stringify({...manifest,minAidesVersion:'0.8.2'}))
  assert.equal(inspect(false).code, 'version')
})
