import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {scenarios} from './scenarios.js';

export function scout(dir, spec=scenarios.refund) {
  const {suite:testFile,source:sourceFile}=spec;
  for (const folder of ['test','nova']) mkdirSync(path.join(dir,folder),{recursive:true});
  copyFileSync(testFile,path.join(dir,testFile));
  const source = readFileSync(sourceFile,'utf8');
  const broken = source.replace(spec.target,spec.broken);
  if (broken === source) throw new Error('Expected payment field missing');
  writeFileSync(path.join(dir,sourceFile),broken);
  writeFileSync(path.join(dir,'broken.js'),broken);
  return {fault:spec.fault,title:spec.title};
}

export function checks(dir, phase, spec=scenarios.refund) {
  const testFile=spec.suite;
  if (!readFileSync(testFile).equals(readFileSync(path.join(dir,testFile))))
    throw new Error('Test suite changed during shift');
  const result = spawnSync(process.execPath,['--test','--test-reporter=tap',testFile],{
    cwd:dir,env:{TZ:"UTC"},encoding:'utf8',timeout:15000
  });
  if (result.error) throw result.error;
  const output = result.stdout;
  writeFileSync(path.join(dir,phase+'.tap'),output);
  const tests = Number(output.match(/^# tests (\d+)/m)?.[1]);
  const passed = Number(output.match(/^# pass (\d+)/m)?.[1]);
  const failed = Array.from(output.matchAll(/^not ok (\d+) - (.+)$/gm),m=>Number(m[1]));
  if (tests!==spec.tests || passed+failed.length!==tests || result.status!==(failed.length ? 1 : 0))
    throw new Error('Incomplete regression suite');
  if (phase==='before') {
    if ((output.match(/code: 'ERR_ASSERTION'/g) || []).length!==failed.length) throw new Error('Unexpected baseline error');
    if (failed.join()!==spec.expected.join()) throw new Error('Unexpected baseline failures');
  } else if (failed.length) {
    throw Object.assign(new Error('Repair rejected by independent tests'),{code:'PATCH_REJECTED'});
  }
  const failures = output.split('\n').filter(line=>line.startsWith('not ok')).join('. ');
  return {tests,passed,failures};
}

