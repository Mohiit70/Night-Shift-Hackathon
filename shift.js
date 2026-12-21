import {verifyWithRetry} from './retry.js';
import {scenario} from './scenarios.js';
import {checkCandidate} from './scripts/gate.js';
import {roles,localModel} from './agents.js';
import path from 'node:path';
import {scout,checks} from './exercise.js';
import {appendFileSync, mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {runShift} from './engine.js';
import {repair} from './repair.js';

const eventsPath = (dir) => path.join(dir, 'events.jsonl');
const logEntry = (dir, stage, status, result, message = '') => {
  const entry = JSON.stringify({time:new Date().toISOString(), stage, status, result, message})+'\n';
  appendFileSync(eventsPath(dir), entry);
};

const runStage = async (dir, stageName, stageFn, args) => {
  logEntry(dir,stageName,'started');
  const startTime = Date.now();
  const pauseName = process.env.ASTRA_PAUSE_BEFORE;
  if (pauseName && pauseName === stageName) {
    console.log(`Pausing for 30 seconds before ${stageName}...`);
    await new Promise(done => setTimeout(done, 30000));
  }

  try {
    const result = await stageFn(dir,args);
    const duration = Date.now() - startTime;
    logEntry(dir, stageName, 'completed', result, '');
    console.log(`✅ ${stageName} completed in ${duration}ms`);
    return result;
  } catch (error) {
    logEntry(dir, stageName, 'failed', null, error.message);
    console.error(`❌ ${stageName} failed: ${error.message}`);
    throw error;
  }
};

const validateDir = (dir) => {
  if (!dir) throw new Error('Directory not provided');
  if (!dir.match(/^[a-z0-9-]+$/i)) throw new Error('Invalid directory ID');
  return dir;
};

export async function shift(id,sha,name='refund') {
  const dir = path.resolve('.astra',validateDir(id));
  mkdirSync(dir,{recursive:true});
  const spec = scenario(name);
  const mission = path.join(dir,'mission.json');
  const config = JSON.stringify({name,sha});
  if (!existsSync(mission)) writeFileSync(mission,config,{flag:'wx'});
  if (readFileSync(mission,'utf8')!==config) throw new Error('Run ID belongs to a different mission');
  const check = (folder,phase)=>checks(folder,phase,spec);
  const propose = (folder,args)=>repair(folder,args,spec);
  const record = (...args)=>logEntry(dir,...args);
  const stages = {
    scout:d=>scout(d,spec),
    reproduce:d=>check(d,'before'),
    diagnose:{instructions:'Explain the likely cause and a safe fix in one sentence.',
      input:'{{nodes.reproduce.content.failures}}. '+spec.contract},
    repair:propose,
    verify:d=>verifyWithRetry(d,{check,repair:propose,record}),
    brief:roles.brief
  };
  if (sha) stages.gate = d=>checkCandidate(d,sha,spec.source);
  const wrapped = Object.fromEntries(Object.entries(stages).map(([name,fn]) =>
    [name,typeof fn==='function' ? args=>runStage(dir,name,fn,args) : fn]));
  const result = await runShift(dir,wrapped,Object.keys(stages),localModel(record));
  if (result.status!=='succeeded') throw new Error('Shift '+result.status);
  console.log('Local verification complete',dir);
}

if (process.argv[1] === import.meta.filename) await shift(process.argv[2] || 'demo',process.argv[3] || undefined, process.argv[4]);
