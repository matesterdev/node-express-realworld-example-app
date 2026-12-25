export interface Mailer {
  send(to: string, subject: string, text: string): Promise<void>;
}

export async function sendReceipt(mailer: Mailer, email: string, invoice: string): Promise<void> {
  await mailer.send(email.trim().toLowerCase(), "Your receipt", invoice);
}
