import {readFileSync} from 'node:fs'
// Verify Sonar's check on the exact published revision, never a branch badge.
import {setTimeout as delay} from 'node:timers/promises'

export async function verifyRevision(sha) {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Expected a commit SHA')
  const url = 'https://api.github.com/repos/Mohiit70/Night-Shift-Hackathon/commits/'+sha+'/check-runs'
  for (let i=0; i<12; i++) {
    const response = await fetch(url,{signal:AbortSignal.timeout(20000)})
    if (!response.ok) throw new Error('GitHub checks returned '+response.status)
    const run = (await response.json()).check_runs.find(r =>
      r.head_sha === sha && r.app?.slug === 'sonarqubecloud' && r.name === 'SonarCloud Code Analysis')
    if (run?.status === 'completed') {
      console.log(sha, run.output.title, run.html_url)
      if (run.conclusion !== 'success' || run.output.title !== 'Quality Gate passed')
        throw new Error('SonarQube approval missing')
      return {sha,check:run.html_url,title:run.output.title}
    }
    if (i===11) throw new Error('No completed SonarQube check for '+sha)
    await delay(15000)
  }
}

export async function checkCandidate(dir,sha,file='nova/refund.js') {
  if (file!=='nova/refund.js' && file!=='nova/contracts.js') throw new Error('Unknown candidate file')
  const result = await verifyRevision(sha)
  const url = 'https://api.github.com/repos/Mohiit70/Night-Shift-Hackathon/contents/'+file+'?ref='+sha
  const reply = await fetch(url,{signal:AbortSignal.timeout(20000)})
  if (!reply.ok) throw new Error('Unable to read approved source')
  const approved = Buffer.from((await reply.json()).content,'base64')
  if (!approved.equals(readFileSync(dir+'/'+file)))
    throw new Error('Candidate differs from the revision checked by SonarQube')
  return result
}

if (process.argv[1] === import.meta.filename) await verifyRevision(process.argv[2])
