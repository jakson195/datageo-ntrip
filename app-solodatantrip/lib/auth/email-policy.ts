/**
 * Regras de e-mail para evitar o uso repetido do trial grátis.
 * - canonicalEmail: tira apelidos "+algo" e, no Gmail, os pontos
 *   (joao.silva+1@gmail.com e joaosilva@gmail.com são a mesma caixa).
 * - isDisposableEmail: bloqueia e-mails temporários conhecidos.
 */

const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "10minutemail.com",
  "10minutemail.net",
  "guerrillamail.com",
  "guerrillamail.net",
  "sharklasers.com",
  "grr.la",
  "temp-mail.org",
  "tempmail.com",
  "tempmail.dev",
  "tempmailo.com",
  "temp-mail.io",
  "yopmail.com",
  "yopmail.net",
  "trashmail.com",
  "trashmail.de",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
  "mintemail.com",
  "emailondeck.com",
  "mohmal.com",
  "moakt.com",
  "tmpmail.org",
  "mail.tm",
  "spamgourmet.com",
  "mailnesia.com",
  "mytemp.email",
  "burnermail.io",
  "inboxkitten.com",
  "linshiyouxiang.net",
]);

export function canonicalEmail(email: string): string {
  const lower = email.trim().toLowerCase();
  const at = lower.lastIndexOf("@");
  if (at <= 0) return lower;

  let local = lower.slice(0, at);
  let domain = lower.slice(at + 1);

  const plus = local.indexOf("+");
  if (plus > 0) local = local.slice(0, plus);

  if (GMAIL_DOMAINS.has(domain)) {
    local = local.replace(/\./g, "");
    domain = "gmail.com";
  }

  return `${local}@${domain}`;
}

export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  if (!domain) return false;
  if (DISPOSABLE_DOMAINS.has(domain)) return true;
  // Subdomínios (ex.: x.mailinator.com)
  return [...DISPOSABLE_DOMAINS].some((d) => domain.endsWith(`.${d}`));
}
