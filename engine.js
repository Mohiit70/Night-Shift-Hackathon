import {FileOmegaDurableTaskJournalStore, ToolRegistry, AgentWorkflowRunner, OmegaRuntime, tool,
  agentStep, ProviderRegistry, defineWorkflow, inputStep, toolStep, outputStep} from '@future-agi/omega-core';
import {mkdirSync, writeFileSync, readFileSync, renameSync, existsSync} from 'node:fs';

export async function runShift(dir, stages, repeatable = [], model) {
  mkdirSync(dir, {recursive:true});
  const checkpointPath = dir+'/checkpoint.json';
  const tools = new ToolRegistry();

  const names = Object.keys(stages);
  const agents = []
  const steps = names.map(name=>{
    const stage = stages[name]
    if (typeof stage !== 'function') {
      const spec = {id:name, name, instructions:stage.instructions, model:model.id, tools:[]}
      agents.push(spec)
      return agentStep(name,spec,{input:stage.input})
    }
    const handoff = name === 'repair' && names.includes('diagnose')
    tools.register(tool({name, description:name,
      inputSchema:handoff ? {diagnosis:'string'} : {},
      annotations:{idempotent:repeatable.includes(name)},
      execute:args=>stage(args)
    }))
    return toolStep(name,name,{arguments:handoff ? {diagnosis:'{{nodes.diagnose.content}}'} : {}})
  })
  const workflow = defineWorkflow({
    id: 'astra',
    name: 'Astra',
    steps: [
      inputStep(),
      ...steps,
      outputStep('final', { inputFrom: 'nodes.' + names.at(-1) + '.content' })
    ]
  }).workflow;

  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools, providers:model ? new ProviderRegistry().register(model) : undefined }),
    journal: {store:new FileOmegaDurableTaskJournalStore(dir+"/journal.jsonl"),runId:"astra"},
    agents,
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
