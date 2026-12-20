export async function refund(request, issue) {
  if (typeof request.requestId !== 'string' || !request.requestId.trim()) {
    throw new Error('Missing or blank requestId');
  }
  if (!request.orderId || typeof request.orderId !== 'string') {
    throw new Error('Missing orderId');
  }
  if (!Number.isSafeInteger(request.cents) || request.cents <= 0) {
    throw new Error('Invalid amount: cents must be a positive integer');
  }

  const payment = {
    orderId: request.orderId,
    cents: request.cents,
    idempotencyKey: request.requestId,
  };
  try {
    return await issue(payment);
  } catch (error) {
    if (error.code !== 'ETIMEDOUT') throw error;
    return issue(payment);
  }
}
