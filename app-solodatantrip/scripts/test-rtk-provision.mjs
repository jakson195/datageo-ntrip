/**
 * Diagnóstico da Reseller API v1 da RTKdata (DATAGEONTRIP).
 *
 * Uso (rode na pasta app-solodatantrip, com a chave no .env.local):
 *   node scripts/test-rtk-provision.mjs                 # testa chave e conexão (não cria nada)
 *   node scripts/test-rtk-provision.mjs --full          # cria uma licença trial de 7 dias (só sandbox)
 *   node scripts/test-rtk-provision.mjs --license <id>  # mostra uma licença existente
 *
 * Interpretação do teste simples:
 *   HTTP 404 → chave e conexão OK (a licença de teste não existe, como esperado)
 *   HTTP 401 → chave errada        HTTP 403 → escopo ou IP não permitido
 *   Erro de rede → URL ou firewall
 */
import { config } from "dotenv";
import { resolve } from "node:path";

config({ path: resolve(process.cwd(), ".env") });
config({ path: resolve(process.cwd(), ".env.local"), override: true });

const NEW_BASE = "https://reseller.rtkdata.com/v1";
const mode = (process.env.RTK_API_MODE ?? "sandbox").trim().toLowerCase();
const isProd = ["production", "prod", "live"].includes(mode);
const key = isProd
  ? (process.env.RTK_API_KEY_PRODUCTION ?? process.env.RTK_API_KEY_LIVE ?? "").trim()
  : (process.env.RTK_API_KEY_TEST ?? process.env.RTK_API_KEY ?? "").trim();
let base = (process.env.RTK_API_BASE_URL ?? NEW_BASE).trim().replace(/\/$/, "");
if (base.includes("onrender.com")) {
  console.warn(`RTK_API_BASE_URL aponta para a API antiga (${base}); usando ${NEW_BASE}.`);
  base = NEW_BASE;
}
const shop = (process.env.RTK_SHOP_NAME ?? "DATAGEONTRIP").trim();

if (!key) {
  console.error(`Chave RTK ausente para o modo "${mode}".`);
  process.exit(1);
}

const args = process.argv.slice(2);
const full = args.includes("--full");
const licenseArg = args.includes("--license") ? args[args.indexOf("--license") + 1] : null;

if (full && (isProd || key.startsWith("rtk_live_"))) {
  console.error("--full só roda com chave de teste (rtk_test_…), para não criar licença real.");
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${key}`,
  Accept: "application/json",
  "User-Agent": `${shop}/1.0`,
};

async function call(method, path, body, idempotencyKey) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...headers,
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* não é JSON */ }
  console.log(`${method} ${path} → HTTP ${res.status} (RTK-Request-Id: ${res.headers.get("RTK-Request-Id") ?? "—"})`);
  return { res, json, text };
}

function redact(value) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(redact);
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, /password|secret/i.test(k) && v ? "[oculto]" : redact(v)]),
  );
}

console.log(`modo=${mode} chave=${key.slice(0, 9)}… base=${base}`);

if (full) {
  const { json, res } = await call(
    "POST",
    "/provision",
    {
      customerName: `${shop} diagnóstico`,
      customerEmail: "diag@datageontrip.com.br",
      customerReference: `${shop}-diag`,
      product: "ntrip_demo",
      trialDurationDays: 7,
    },
    `${shop}-diag-${Date.now()}`,
  );
  console.log(JSON.stringify(redact(json), null, 2));
  const id = json?.id ?? json?.licenseId ?? json?.license_id ?? json?.license?.id;
  if (res.ok && id) {
    console.log("\nLendo a licença criada:");
    const read = await call("GET", `/licenses/${encodeURIComponent(id)}`);
    console.log(JSON.stringify(redact(read.json), null, 2));
  }
} else if (licenseArg) {
  const { json } = await call("GET", `/licenses/${encodeURIComponent(licenseArg)}`);
  console.log(JSON.stringify(redact(json), null, 2));
} else {
  const { res, json, text } = await call("GET", "/licenses/diag-nao-existe");
  const hint = {
    404: "Chave e conexão OK.",
    401: "Chave inválida ou expirada.",
    403: "Chave sem escopo ou IP fora da lista permitida.",
  }[res.status];
  console.log(hint ?? (json ? JSON.stringify(json, null, 2) : text.slice(0, 300)));
}
