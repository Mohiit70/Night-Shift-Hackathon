// Only the two advisory agents use the loopback chat endpoint. Neither can edit files.
export const roles = {
  diagnose: {
    instructions:'You are the refund investigator. Explain the likely cause of both failures and suggest a safe deduplication strategy in one short sentence.',
    input:'{{nodes.reproduce.content.failures}}. The bank accepts idempotencyKey. Separate partial refunds on one order must succeed.'
  },
  brief: {
    instructions:'You write an operator handoff in one short sentence. Use only the measured counts. Never imply production changes or a cloud quality gate decision.',
    input:'Nova local tests passed before repair: {{nodes.reproduce.content.passed}} of {{nodes.reproduce.content.tests}}. After repair: {{nodes.verify.content.passed}} of {{nodes.verify.content.tests}}. Repair by {{nodes.repair.content.tool}}.'
  }
}

export function localModel(record) {
  return {
    id:'astra-local', supports:['text'],
    async generate({agent,messages}) {
      record(agent.id,'started')
      const response = await fetch('http://127.0.0.1:'+Number(process.env.ASTRA_MODEL_PORT || 9931)+'/v1/chat/completions',{
        method:'POST', headers:{'Content-Type':'application/json'},
        signal:AbortSignal.timeout(300000),
        body:JSON.stringify({model:'qwen3',temperature:0,max_tokens:100,
          messages:messages.map(({role,content})=>({role,content}))})
      })
      if (!response.ok) throw new Error('Local model returned '+response.status)
      const content = (await response.json()).choices[0].message.content.trim()
      if (!content) throw new Error('Agent returned no advice')
      record(agent.id,'completed',{content})
      return {content}
    }
  }
}
