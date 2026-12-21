import * as fs from 'node:fs';
import * as path from 'node:path';

export function summarize(dir) {
  const events = [];
  const file = path.join(dir, 'events.jsonl');
  if (!fs.existsSync(file)) return { id: path.basename(dir), events: [], before: null, after: null, started: null, ended: null, status: 'incomplete' };

  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.pop(); // An in-progress final write has no terminating newline.
  for (const line of lines) if (line.trim()) events.push(JSON.parse(line));

  function counts(phase) {
    const tap = path.join(dir, phase+'.tap');
    if (!fs.existsSync(tap)) return null;
    const text = fs.readFileSync(tap,'utf8');
    const tests = Number(text.match(/^# tests (\d+)/m)?.[1]);
    const pass = Number(text.match(/^# pass (\d+)/m)?.[1]);
    const fail = Number(text.match(/^# fail (\d+)/m)?.[1]);
    return tests > 0 && pass + fail === tests ? {tests,pass,fail} : null;
  }
  const before = counts('before');
  const after = counts('after');
  const verification = events.findLast(e=>e.stage==='verify');
  let lastStatus = 'incomplete';
  if (verification?.status==='completed' && after?.fail===0) lastStatus = 'verified';
  if (events.at(-1)?.status==='failed' || after?.fail>0) lastStatus = 'failed';

  const started = events.length > 0 ? events[0].time : null;
  const ended = events.length > 0 ? events[events.length - 1].time : null;

  return {
    id: path.basename(dir),
    events,
    before,
    after,
    started,
    ended,
    status: lastStatus
  };
}

export function markdown(summary) {
  const { id, before, after, status } = summary;

  let report = `# ASTRA morning report · ${id}\n\n`;
  const scenario = summary.events.find(e => e.stage==='scout' && e.result)?.result.title
  if (scenario) report += scenario+'\n\n'
  const rejected = summary.events.find(e=>e.stage==='retry' && e.status==='started')
  if (rejected) {
    report += '## First proposal rejected\n'
    for (const failure of rejected.result.failures) report += '- '+failure+'\n'
    report += '\n'
  }
  report += `## Regression checks\n`;
  if (before) {
    report += `- Before: ${before.tests} tests (${before.pass} passed, ${before.fail} failed)\n`;
  } else {
    report += `- No pre-test data\n`;
  }
  if (after) {
    report += `- After: ${after.tests} tests (${after.pass} passed, ${after.fail} failed)\n`;
  } else {
    report += `- No post-test data\n`;
  }

  report += '\n## Local verification · '+status+'\n';
  const gate = summary.events.findLast(e=>e.stage==='gate')
  if (gate?.status==='completed') report += 'Candidate matches '+gate.result.sha+' · '+gate.result.check+'\n'
  else report += 'This sandbox result does not establish SonarQube approval. Run npm run gate on the published revision.\n';
  report += '\n## Timeline (UTC)\n';
  for (const e of summary.events) {
    report += '- '+e.time+' · '+e.stage+' · '+e.status+'\n';
    if (e.result?.edit) report += '\n    '+e.result.file+' → '+e.result.edit+'\n\n'
    if (e.result?.content) report += '\n    '+e.result.content.replaceAll('\n','\n    ')+'\n\n';
  }
  return report;
}
