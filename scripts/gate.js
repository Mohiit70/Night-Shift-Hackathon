// Verify Sonar's check on the exact published revision, never a branch badge.
import {setTimeout as delay} from 'node:timers/promises'

const sha = process.argv[2]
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
    break
  }
  if (i===11) throw new Error('No completed SonarQube check for '+sha)
  await delay(15000)
}
