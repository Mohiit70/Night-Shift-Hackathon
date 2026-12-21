import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {resolve,isAbsolute,basename} from 'node:path'

import {scenarios} from './scenarios.js'

export function candidate(source, answer, spec=scenarios.refund) {
  const marker = spec.broken
  if (!source.includes(marker)) throw new Error('Missing injection site')
  const patch = answer.trim().replace(/^```(?:js|javascript)?\s*/,'').replace(/```$/,'').trim()
  const selected = ['A','B','C'].indexOf(patch)
  if (selected >= 0 && selected < spec.choices.length)
    return source.replace(marker,spec.choices[selected])
  const expression = patch.replaceAll('"',"'").replace(/;$/,'')
  if (spec.choices.includes(expression)) return source.replace(marker,expression)
  // Only a single field selection can cross the model boundary.
  const match = /^idempotencyKey:\s*request\.(requestId|orderId),?$/.exec(patch)
  if (spec!==scenarios.refund || !match)
    throw new Error('Rejected unexpected Tirion output')
  return source.replace(marker,'idempotencyKey: request.'+match[1]+',')
}

function atomic(file,content) {
  writeFileSync(file+'.tmp',content)
  renameSync(file+'.tmp',file)
}

export async function repair(dir,{diagnosis,retry=false}={},spec=scenarios.refund) {
  const sourcePath = resolve(dir,spec.source)
  const source = readFileSync(dir+'/broken.js','utf8')
  const failures = readFileSync(dir+'/before.tap','utf8').split('\n').filter(s=>s.startsWith('not ok'))
  const prompt = [
    'Investigator note: '+(diagnosis || 'Unavailable'),
    spec.contract, ...failures, source,
    spec.instruction,
    ...spec.choices.map((choice,index)=>'ABC'[index]+' = '+choice),
    'Answer with only the letter of the selected replacement.'
  ].join('\n')
  const response = resolve(dir,retry ? 'retry.txt' : 'repair.txt')
  if (!existsSync(response)) {
    const executable = process.env.TIRION_BIN
    if (!executable || !isAbsolute(executable) || basename(executable)!=='tirion')
      throw new Error('Set TIRION_BIN to the absolute path to your trusted Tirion executable')
    const answer = execFileSync(executable,[
      '--mode','ask','--no-subagents','--ephemeral','--max-model-requests','1',
      '--prompt-permission-mode','fail-on-ask','--instructions-file',resolve('repair.md'),
      '--prompt',prompt
    ],{cwd:dir,encoding:'utf8',timeout:900000,stdio:['ignore','pipe','inherit']})
    atomic(response,answer)
  }
  const fixed = candidate(source,readFileSync(response,'utf8'),spec)
  atomic(sourcePath,fixed)
  const line = source.slice(0,source.indexOf(spec.broken)).split('\n').length
  return {tool:'Tirion',file:spec.source,edit:fixed.split('\n')[line-1].trim()}
}
