import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
const testFile = 'test/refund.test.js';
const sourceFile = 'nova/refund.js';

export function scout(dir) {
  for (const folder of ['test','nova']) mkdirSync(path.join(dir,folder),{recursive:true});
  copyFileSync(testFile,path.join(dir,testFile));
  const source = readFileSync(sourceFile,'utf8');
  const broken = source.replace('idempotencyKey: request.requestId,','/* ASTRA_KEY */');
  if (broken === source) throw new Error('Expected payment field missing');
  writeFileSync(path.join(dir,sourceFile),broken);
  writeFileSync(path.join(dir,'broken.js'),broken);
  return {fault:'missing idempotency key'};
}

export function checks(dir, phase) {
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
  if (!(tests >= 6)) throw new Error('Incomplete refund suite');
  if (phase==='before') {
    if (result.status!==1 || tests-passed!==2 || !output.includes('not ok 1 - a lost receipt')
        || !output.includes('not ok 2 - concurrent redelivery') || !output.includes('ERR_ASSERTION'))
      throw new Error('Expected both duplicate refund failures');
  } else if (result.status!==0 || tests!==passed) {
    throw new Error('Repair rejected by independent tests');
  }
  const failures = output.split('\n').filter(line=>line.startsWith('not ok')).join('. ');
  return {tests,passed,failures};
}

