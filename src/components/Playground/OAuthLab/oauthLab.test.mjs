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

test("abbreviations in shown texts are marked as terms with an explanation", () => {
  const files = [
    ...readdirSync(join(here, "flows")).filter((f) => f.endsWith(".js") && f !== "index.js").map((f) => join(here, "flows", f)),
    join(here, "overview.js"),
  ];
  // Short labels on buttons, chips and headings show plain text; they are not checked.
  const plainKeys = new Set(["term", "full", "label", "carries", "audience", "status", "subtitle", "name"]);
  const abbr = /(?<![\w./_\-@])(?<!Expenses )(?<!Graph )(?<!Web )(SPAs?|APIs?|BFF|CLI|PKCE|MSAL|URLs?|MFA|JWTs?|RFC|JWKS|SSO|SSH|GUIDs?|JSON|CSRF|XSS|CORS)(?![\w=_/@])/;
  const unmarked = [];
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/\b(en|de):\s*("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)/g)) {
      const key = src.slice(Math.max(0, m.index - 400), m.index).match(/(\w+):\s*\{[^{}]*$/)?.[1];
      if (plainKeys.has(key)) continue;
      const body = m[2].slice(1, -1);
      const outside = body.replace(/\[\[[^\]]*\]\]/g, "").replace(/\$\{[^}]*\}/g, "");
      const hit = outside.match(abbr);
      if (hit && !body.includes("[[")) unmarked.push(`${file.split("/").pop()}: ${hit[1]} in "${body.slice(0, 60)}…"`);
    }
  }
  assert.deepEqual(unmarked, []);
});
