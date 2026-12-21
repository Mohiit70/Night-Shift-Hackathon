import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {audit} from '../scripts/audit.js'

test('audit distinguishes interrupted, short, blocked and unsupported runs',t=>{
  const dir=mkdtempSync(join(tmpdir(),'audit-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const path=join(dir,'fixture.jsonl')
  const rows=[]
  function add(event,ms,fields={}){
    rows.push({batch:'night-1000000000000',sha:'a'.repeat(40),time:new Date(ms).toISOString(),event,...fields})
  }
  function read(){
    writeFileSync(path,rows.map(row=>JSON.stringify(row)).join('\n'))
    return audit(path)
  }
  add('started',0)
  assert.throws(read,/Incomplete/)
  for(let i=0;i<13;i++){
    const id='night-1000000000000-'+i
    add('checking',i*1800000,{id,scenario:['refund','receipt','decision'][i%3]})
    add('blocked',i*1800000,{id})
  }
  add('finished',21600000,{elapsedMs:1,failed:13})
  assert.throws(read,/six hours/)
  rows.at(-1).elapsedMs=21600000
  assert.equal(read().blocked,13)
  rows[2].event='approved'
  assert.throws(read,/supporting evidence/)
})
