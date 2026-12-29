import "server-only";
import type { SESv2Client } from "@aws-sdk/client-sesv2";
import { env } from "@/lib/env";

let client: SESv2Client | undefined;
/** Plain-text email through Amazon SES (AWS backend only). The server's own AWS role gives the permission, so there is no key to keep. */
export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const from = env.mailFrom(); if (!from) throw new Error("MAIL_FROM is not set on the server");
  const { SendEmailCommand, SESv2Client: Client } = await import("@aws-sdk/client-sesv2");
  client ??= new Client({ region: env.awsRegion(), maxAttempts: 2 });
  await client.send(new SendEmailCommand({ FromEmailAddress: from, Destination: { ToAddresses: [to] }, Content: { Simple: { Subject: { Data: subject, Charset: "UTF-8" }, Body: { Text: { Data: text, Charset: "UTF-8" } } } } }), { abortSignal: AbortSignal.timeout(8000) });
}
