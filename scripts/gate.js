// Verify Sonar's check on the exact published revision, never a branch badge.
import {execFileSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'

const sha = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const url = 'https://api.github.com/repos/Mohiit70/Night-Shift-Hackathon/commits/'+sha+'/check-runs'
for (let i=0; i<12; i++) {
  const response = execFileSync('curl',['--max-time','20','-fsS',url],{encoding:'utf8'})
  const run = JSON.parse(response).check_runs.find(r =>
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
