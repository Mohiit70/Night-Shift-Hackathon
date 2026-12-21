// Each exercise edits one bounded expression in a disposable source copy.
const contracts = {source:'nova/contracts.js', suite:'test/contracts.test.js', tests:5}

export const scenarios = {
  refund:{
    source:'nova/refund.js', suite:'test/refund.test.js', tests:6,
    title:'Lost receipt recovery', fault:'missing idempotency key',
    target:'idempotencyKey: request.requestId,', broken:'/* ASTRA_KEY */',
    expected:[1,2],
    contract:'One order may have multiple partial refunds. Each requestId is unique and stable across redelivery. The bank deduplicates on idempotencyKey.',
    instruction:'Choose the property that deduplicates a single refund without merging distinct refunds on one order.',
    choices:['idempotencyKey: request.orderId,','idempotencyKey: request.requestId,']
  },
  receipt:{
    ...contracts, title:'Bank response migration', fault:'legacy receipt lookup',
    target:'reply?.receipt ?? reply', broken:'reply /* ASTRA_RECEIPT */',
    expected:[1,2],
    contract:'New bank responses put the transaction ID inside receipt. Legacy responses only have a top-level id. Prefer the nested object when provided.',
    instruction:'Choose the expression for the receipt OBJECT, before reading its id. A legacy reply has no receipt property. Its receipt object must be the reply itself. A nested-only lookup loses legacy transactions.',
    choices:['reply','reply?.receipt','reply?.receipt ?? reply']
  },
  decision:{
    ...contracts, title:'Model output validation', fault:'untyped refund approval',
    target:"typeof decision.approved !== 'boolean'", broken:"decision.approved == null /* ASTRA_TYPE */",
    expected:[4],
    contract:'The approval field in a model decision must be a JSON boolean. Reject strings and numbers, including truthy values.',
    instruction:"Select the predicate that is true for every invalid approval type.",
    choices:["decision.approved == null","typeof decision.approved !== 'boolean'"]
  }
}

export function scenario(name) {
  if (!Object.hasOwn(scenarios,name)) throw new Error('Unknown exercise')
  return scenarios[name]
}
