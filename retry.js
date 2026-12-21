import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {join} from 'node:path'

export async function verifyWithRetry(dir,{check,repair,record}) {
  const rejectedFile = join(dir,'rejected.json')
  if (!existsSync(rejectedFile)) {
    try {
      return check(dir,'after')
    } catch (error) {
      if (error.code !== 'PATCH_REJECTED') throw error
      const tap = readFileSync(join(dir,'after.tap'),'utf8')
      const failures = tap.split('\n').filter(line=>line.startsWith('not ok '))
      if (!failures.length) throw error
      const patch = readFileSync(join(dir,'repair.txt'),'utf8')
      writeFileSync(rejectedFile+'.tmp',JSON.stringify({tap,patch,failures}))
      renameSync(rejectedFile+'.tmp',rejectedFile)
    }
  }

  // A resumed verifier must preserve the first rejection even after after.tap changes.
  const {patch,failures} = JSON.parse(readFileSync(rejectedFile,'utf8'))
  record('retry','started',{failures})
  try {
    const proposal = await repair(dir,{
      retry:true,
      diagnosis:'Rejected '+patch.trim()+'. Choose a different option. '+failures.join('\n')
    })
    const result = check(dir,'after')
    record('retry','completed',{...result,...proposal})
    return result
  } catch (error) {
    record('retry','failed',null,error.message)
    throw error
  }
}
