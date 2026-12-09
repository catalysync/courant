import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Cloudflare Email Service `send_email` binding (wrangler.jsonc `send_email: [{ name: "EMAIL" }]`). */
interface EmailBinding {
  send(message: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
}

const DEFAULT_FROM = "Courant <courant@mail.nagara.cloud>";

function emailEnv(): { binding?: EmailBinding; from: string } {
  let env: Record<string, unknown> = {};
  try {
    env = (getCloudflareContext()?.env ?? {}) as Record<string, unknown>;
  } catch {
    // Outside a request (build, scripts): no bindings.
  }
  const from = (env.EMAIL_FROM as string | undefined) ?? process.env.EMAIL_FROM ?? DEFAULT_FROM;
  return { binding: env.EMAIL as EmailBinding | undefined, from };
}

/**
 * Send a transactional email through Cloudflare Email Service (mail.nagara.cloud is onboarded).
 * Without the binding (local dev) the email is logged instead. Fail-open: errors are logged,
 * never thrown, so a mail outage cannot break sign-up or password reset.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const { binding, from } = emailEnv();
  if (!binding) {
    console.log(`[email:not-configured] to=${to} subject=${subject}\n${text}`);
    return;
  }
  try {
    await binding.send({ from, to, subject, text });
  } catch (e) {
    console.error("[email] Cloudflare Email send failed", e);
  }
}
