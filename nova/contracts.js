export function receiptId(reply) {
  const receipt = reply?.receipt ?? reply;
  if (!receipt?.id) {
    throw new TypeError("Receipt ID is required and must be a non-blank string");
  }
  if (typeof receipt.id !== 'string' || receipt.id.trim() === '') {
    throw new TypeError("Receipt ID must be a non-blank string");
  }
  return receipt.id;
}

export function parseDecision(text) {
  try {
    const decision = JSON.parse(text);
    if (typeof decision.approved !== 'boolean') {
      throw new TypeError("approved must be a boolean");
    }
    if (typeof decision.cents !== 'number' || decision.cents <= 0 || !Number.isSafeInteger(decision.cents)) {
      throw new TypeError("cents must be a positive safe integer");
    }
    return { approved: decision.approved, cents: decision.cents };
  } catch (cause) {
    throw new TypeError("Invalid JSON or decision format: approved must be a boolean and cents must be a positive safe integer", {cause});
  }
}
