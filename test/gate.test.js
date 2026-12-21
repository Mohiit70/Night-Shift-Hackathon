import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {verifyRevision,checkCandidate} from '../scripts/gate.js'

const sha='a'.repeat(40)
const run={
  head_sha:sha,app:{slug:'sonarqubecloud'},name:'SonarCloud Code Analysis',
  status:'completed',conclusion:'success',output:{title:'Quality Gate passed'},
  html_url:'https://github.com/example/check'
}

test('gate accepts only the matching Sonar run and identical published source',async t=>{
  const file='nova/refund.js'
  const content=readFileSync(file,'base64')
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.endsWith('/check-runs'))return Response.json({check_runs:[
      {...run,head_sha:'b'.repeat(40),conclusion:'failure'},
      {...run,app:{slug:'other'},conclusion:'failure'},run
    ]})
    assert.ok(url.endsWith('/contents/'+file+'?ref='+sha))
    return Response.json({content})
  })
  await assert.rejects(checkCandidate('.',sha,'../file'),/Unknown candidate/)
  assert.equal((await checkCandidate('.',sha)).sha,sha)
  await assert.rejects(verifyRevision('main'),/Expected a commit SHA/)
})

test('a different candidate cannot inherit the published gate',async t=>{
  t.mock.method(globalThis,'fetch',async url=>Response.json(
    url.endsWith('/check-runs') ? {check_runs:[run]} : {content:Buffer.from('different').toString('base64')}
  ))
  await assert.rejects(checkCandidate('.',sha),/Candidate differs/)
})

test('failed or unavailable cloud checks block approval',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json({check_runs:[{...run,conclusion:'failure'}]}))
  await assert.rejects(verifyRevision(sha),/approval missing/)
  fetch.mock.mockImplementation(async()=>new Response(null,{status:503}))
  await assert.rejects(verifyRevision(sha),/503/)
})
