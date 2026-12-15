// Run with: npm run test:oauth-lab
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import {
  b64url,
  b64urlToBytes,
  sha256B64url,
  createSigningKey,
  signJwt,
  verifyJwt,
  thumbprintSha256,
  decodeJwt,
  tamper,
} from "./engine/crypto.js";
import { GLOSSARY } from "./engine/glossary.js";
import { localize, tr } from "../../../i18n/localize.js";

const here = dirname(fileURLToPath(import.meta.url));

test("PKCE S256 challenge equals Node's own SHA-256, base64url-encoded", async () => {
  for (const verifier of ["dBjftJeZ4CVP-mJ92K27uhbUJU1p1r_wW1gFWFOEjXk", "a", "x".repeat(128)]) {
    const expected = createHash("sha256").update(verifier).digest("base64url");
    assert.equal(await sha256B64url(verifier), expected);
  }
});

test("base64url round-trips bytes and uses no padding or +/", () => {
  const bytes = new Uint8Array(256).map((_, i) => i);
  const text = b64url(bytes);
  assert.doesNotMatch(text, /[+/=]/);
  assert.deepEqual(b64urlToBytes(text), bytes);
});

test("a signed JWT verifies, decodes, and fails after one changed character", async () => {
  const key = await createSigningKey();
  const token = await signJwt({ typ: "JWT", alg: "RS256" }, { sub: "mia", n: 1 }, key);
  const { header, payload } = decodeJwt(token);
  assert.equal(header.kid, key.kid);
  assert.deepEqual(payload, { sub: "mia", n: 1 });
  assert.equal(await verifyJwt(token, key.publicKey), true);
  assert.equal(await verifyJwt(tamper(token), key.publicKey), false);
  const other = await createSigningKey();
  assert.equal(await verifyJwt(token, other.publicKey), false);
});

test("a PS256 client assertion key signs with RSA-PSS and has a SHA-256 thumbprint", async () => {
  const key = await createSigningKey("PS256");
  assert.equal(key.alg, "PS256");
  const token = await signJwt({ alg: "PS256", typ: "JWT" }, { sub: "app" }, key);
  assert.equal(decodeJwt(token).header.alg, "PS256");
  assert.equal(await verifyJwt(token, key.publicKey), true);
  assert.equal(await verifyJwt(tamper(token), key.publicKey), false);
  const rsKey = await createSigningKey();
  assert.equal(await verifyJwt(token, rsKey.publicKey), false);
  const thumb = await thumbprintSha256(key);
  assert.match(thumb, /^[A-Za-z0-9_-]{43}$/);
});

test("signJwt refuses a header alg that does not match the key", async () => {
  const rsKey = await createSigningKey();
  await assert.rejects(signJwt({ alg: "PS256", typ: "JWT" }, {}, rsKey), /PS256/);
  const psKey = await createSigningKey("PS256");
  await assert.rejects(signJwt({ alg: "RS256", typ: "JWT" }, {}, psKey), /RS256/);
});

test("localize picks the language, falls back to English, keeps keys and functions", async () => {
  const key = await createSigningKey();
  const fn = () => 1;
  const data = { a: { en: "Hello", de: "Hallo" }, b: [{ en: "x" }], c: "plain", key, fn };
  const de = localize(data, "de");
  assert.equal(de.a, "Hallo");
  assert.equal(de.b[0], "x");
  assert.equal(de.c, "plain");
  assert.equal(de.key.publicKey, key.publicKey);
  assert.equal(de.fn, fn);
  assert.equal(tr({ en: "Hi", de: "Hoi" }, "fr"), "Hi");
});

test("every [[term]] in flows, overview and glossary has an entry", () => {
  const files = [
    ...readdirSync(join(here, "flows")).filter((f) => f.endsWith(".js") && f !== "index.js").map((f) => join(here, "flows", f)),
    join(here, "overview.js"),
    join(here, "engine", "glossary.js"),
    join(here, "engine", "claims.js"),
    join(here, "i18n.js"),
  ];
  const shared = new Set(Object.keys(GLOSSARY));
  const missing = [];
  for (const file of files) {
    const src = readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, "");
    // Terms a flow defines itself: keys of its glossary object.
    const own = new Set([...src.matchAll(/^\s+"?([a-z0-9-]+)"?: \{\s*\n?\s*term:/gm)].map((m) => m[1]));
    for (const m of src.matchAll(/\[\[([a-z0-9-]+)/g)) {
      if (!shared.has(m[1]) && !own.has(m[1])) missing.push(`${file.split("/").pop()}: ${m[1]}`);
    }
    for (const list of src.matchAll(/terms: \[([^\]]*)\]/g)) {
      for (const id of list[1].matchAll(/"([a-z0-9-]+)"/g)) {
        if (!shared.has(id[1]) && !own.has(id[1])) missing.push(`${file.split("/").pop()}: ${id[1]}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

const flowFiles = () =>
  readdirSync(join(here, "flows")).filter((f) => f.endsWith(".js") && f !== "index.js").map((f) => join(here, "flows", f));

test("every abbreviation in a shown text is explained by a term in that text", () => {
  const files = [...flowFiles(), join(here, "overview.js")];
  // Short labels on buttons, chips and headings show plain text; they are not checked.
  const plainKeys = new Set(["term", "full", "label", "carries", "audience", "status", "subtitle", "name", "pkceHolder", "issuer"]);
  const abbr =
    /(?<![\w./_\-@<])(?<!Expenses )(?<!Graph )(?<!Web )(SPAs?|APIs?|BFF|CLI|PKCE|MSAL|URLs?|URIs?|MFA|JWTs?|RFC|JWKS|SSO|SSH|GUIDs?|JSON|CSRF|XSS|CORS|CSV|VMs?|IoT|AWS|SDKs?|RSA|PS256|HTTPS?|CI(?:\/CD)?)(?![\w=_/@>])/g;
  const unexplained = [];
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/\b(en|de):\s*("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)/g)) {
      const key = src.slice(Math.max(0, m.index - 400), m.index).match(/(\w+):\s*\{[^{}]*$/)?.[1];
      if (plainKeys.has(key)) continue;
      const body = m[2].slice(1, -1);
      // What the terms in this text show, e.g. "SPA", "token endpoint".
      const shown = [...body.matchAll(/\[\[[a-z0-9-]+\|?([^\]]*)\]\]/g)].map((t) => t[1].toLowerCase()).join(" ");
      const outside = body.replace(/\[\[[^\]]*\]\]/g, " ").replace(/\$\{[^}]*\}/g, " ");
      for (const hit of outside.matchAll(abbr)) {
        const word = hit[1].replace(/s$/, "").toLowerCase();
        if (!shown.includes(word)) unexplained.push(`${file.split("/").pop()}: ${hit[1]} in "${body.slice(0, 70)}…"`);
      }
    }
  }
  assert.deepEqual(unexplained, []);
});

test("flows do not redefine terms of the shared glossary", () => {
  const shared = new Set(Object.keys(GLOSSARY));
  const clashes = [];
  for (const file of flowFiles()) {
    const src = readFileSync(file, "utf8");
    const block = src.slice(src.indexOf("glossary:"));
    for (const m of block.matchAll(/^\s+"?([a-z0-9-]+)"?: \{\s*\n?\s*term:/gm)) {
      if (shared.has(m[1])) clashes.push(`${file.split("/").pop()}: ${m[1]}`);
    }
  }
  assert.deepEqual(clashes, []);
});

test("every glossary term is defined once, across the shared glossary and all flows", async () => {
  // Flows import without file extensions (as Next.js resolves them); add ".js" here.
  const { registerHooks } = await import("node:module");
  registerHooks({
    resolve(spec, ctx, next) {
      try {
        return next(spec, ctx);
      } catch (e) {
        if (spec.startsWith(".") && !spec.endsWith(".js")) return next(`${spec}.js`, ctx);
        throw e;
      }
    },
  });
  const { default: FLOWS } = await import("./flows/index.js");
  const sources = [["shared", GLOSSARY], ...FLOWS.map((f) => [f.id, f.glossary || {}])];
  const ids = new Map();
  const terms = new Map();
  for (const [src, glossary] of sources) {
    for (const [id, raw] of Object.entries(glossary)) {
      ids.set(id, [...(ids.get(id) || []), src]);
      const term = Array.isArray(raw) ? raw[0] : raw.term;
      for (const lang of ["en", "de"]) {
        const shown = String(tr(term, lang)).toLowerCase().replace(/\s*\(.*\)/, "").trim();
        terms.set(`${lang}:${shown}`, [...(terms.get(`${lang}:${shown}`) || []), `${src}/${id}`]);
      }
    }
  }
  const twice = [
    ...[...ids].filter(([, s]) => s.length > 1).map(([id, s]) => `id ${id} in ${s.join(", ")}`),
    ...[...terms].filter(([, s]) => new Set(s).size > 1).map(([t, s]) => `term ${t} as ${[...new Set(s)].join(", ")}`),
  ];
  assert.deepEqual(twice, []);
});
