import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {resolve,isAbsolute,basename} from 'node:path'

const marker = '/* ASTRA_KEY */'

export function candidate(source, answer) {
  if (!source.includes(marker)) throw new Error('Missing injection site')
  const patch = answer.trim().replace(/^```(?:js|javascript)?\s*/,'').replace(/\s*```$/,'').trim()
  // Only a single field selection can cross the model boundary.
  if (!/^idempotencyKey:\s*request\.(requestId|orderId),?$/.test(patch))
    throw new Error('Rejected unexpected Tirion output')
  return source.replace(marker,patch.endsWith(',') ? patch : patch+',')
}

function atomic(file,content) {
  writeFileSync(file+'.tmp',content)
  renameSync(file+'.tmp',file)
}

export async function repair(dir,{diagnosis}={}) {
  const sourcePath = dir+'/nova/refund.js'
  const source = readFileSync(dir+'/broken.js','utf8')
  const failures = readFileSync(dir+'/before.tap','utf8').split('\n').filter(s=>s.startsWith('not ok'))
  const prompt = [
    'Investigator note: '+(diagnosis || 'Unavailable'),
    'Complete the missing payment property at /* ASTRA_KEY */.',
    'The bank uses idempotencyKey to deduplicate transfers. One order can have several distinct refund requests.',
    'Choose the stable request field that identifies a single refund across retries.',
    'Respond with ONLY the missing JavaScript property line in the form idempotencyKey: request.FIELD,',
    'No tools or explanation.', ...failures, source
  ].join('\n')
  const response = dir+'/repair.txt'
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
  const fixed = candidate(source,readFileSync(response,'utf8'))
  atomic(sourcePath,fixed)
  return {tool:'Tirion',field:'idempotencyKey'}
}
