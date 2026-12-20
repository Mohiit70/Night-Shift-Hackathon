import {FileOmegaDurableTaskJournalStore, ToolRegistry, AgentWorkflowRunner, OmegaRuntime, tool,
  defineWorkflow, inputStep, toolStep, outputStep} from '@future-agi/omega-core';
import {mkdirSync, writeFileSync, readFileSync, renameSync, existsSync} from 'node:fs';

export async function runShift(dir, stages, repeatable = []) {
  mkdirSync(dir, {recursive:true});
  const checkpointPath = dir+'/checkpoint.json';
  const tools = new ToolRegistry();

  const names = Object.keys(stages);
  for (const name of names) {
    tools.register(tool({name, description:name, inputSchema:{}, annotations:{idempotent:repeatable.includes(name)}, execute:()=>stages[name]()}));
  }
  const workflow = defineWorkflow({
    id: 'astra',
    name: 'Astra',
    steps: [
      inputStep(),
      ...names.map(name => toolStep(name, name, { arguments: {} })),
      outputStep('final', { inputFrom: 'nodes.' + names.at(-1) + '.content' })
    ]
  }).workflow;

  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools }),
    journal: {store:new FileOmegaDurableTaskJournalStore(dir+"/journal.jsonl"),runId:"astra"},
    agents: [],
    onEvent(event) {
      if (event.kind !== 'workflow.checkpointed') return;
      writeFileSync(checkpointPath+'.tmp', JSON.stringify(event.checkpoint));
      renameSync(checkpointPath+'.tmp',checkpointPath);
    }
  });

  if (!existsSync(checkpointPath)) {
    return runner.run(workflow, {input:{mission:'refund'}});
  }
  const checkpoint = JSON.parse(readFileSync(checkpointPath,'utf8'));
  return runner.resume(workflow, {input:checkpoint.state.input}, {checkpoint});
}
