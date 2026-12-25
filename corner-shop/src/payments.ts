/** Thin client for the payment provider. Amounts are in cents. */
export interface Payments {
  charge(customerId: number, amountCents: number): Promise<{ paymentId: string }>;
  refund(paymentId: string, amountCents: number): Promise<void>;
  chargeDeposit(customerId: number, amountCents: number): Promise<{ paymentId: string }>;
}

export const payments: Payments = {
  async charge(customerId, amountCents) {
    const response = await call("/charges", { customerId, amountCents });
    return { paymentId: response.id as string };
  },
  async chargeDeposit(customerId, amountCents) {
    const response = await call("/deposits", { customerId, amountCents });
    return { paymentId: response.id as string };
  },
  async refund(paymentId, amountCents) {
    await call("/refunds", { paymentId, amountCents });
  },
};

async function call(path: string, body: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(`${process.env.PAYMENTS_URL}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Payment provider answered ${response.status}`);
  return (await response.json()) as Record<string, unknown>;
}
