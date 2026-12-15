// Real cryptography for a simulated identity provider. Everything runs in the browser
// with WebCrypto: keys are created per visit, tokens are genuinely signed (RS256), and
// PKCE challenges are genuine SHA-256 hashes, so readers can verify them.

const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64urlToBytes(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export const b64urlJson = (obj) => b64url(enc.encode(JSON.stringify(obj)));

export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));

// 32 random bytes give a 43 character base64url string, the minimum PKCE length.
export const randomString = (bytes = 32) => b64url(randomBytes(bytes));

export async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

export async function sha256B64url(text) {
  return b64url(await sha256(text));
}

export async function createPkce() {
  const verifier = randomString(32);
  const challenge = await sha256B64url(verifier);
  return { verifier, challenge };
}

// RS256 = RSASSA-PKCS1-v1_5, what Entra and GitHub sign their tokens with.
// PS256 = RSASSA-PSS, what Microsoft documents for client assertions.
const RSA_PARAMS = { modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const ALGS = {
  RS256: { gen: { name: "RSASSA-PKCS1-v1_5", ...RSA_PARAMS }, sign: { name: "RSASSA-PKCS1-v1_5" } },
  PS256: { gen: { name: "RSA-PSS", ...RSA_PARAMS }, sign: { name: "RSA-PSS", saltLength: 32 } },
};
const signParams = (cryptoKey) =>
  cryptoKey.algorithm.name === "RSA-PSS" ? ALGS.PS256.sign : ALGS.RS256.sign;

// A signing key as an identity provider would publish it: the public half as a JWK
// with a key id (kid), the private half never leaves this module's caller.
export async function createSigningKey(alg = "RS256") {
  const pair = await crypto.subtle.generateKey(ALGS[alg].gen, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  const kid = (await sha256B64url(jwk.n)).slice(0, 27);
  return {
    alg,
    kid,
    privateKey: pair.privateKey,
    publicKey: pair.publicKey,
    jwk: { kty: "RSA", use: "sig", kid, n: jwk.n, e: jwk.e },
  };
}

export async function signJwt(header, payload, key) {
  // A header that names another algorithm than the key uses would produce a token
  // no JOSE library can verify; fail loudly instead.
  if (header.alg && key.alg && header.alg !== key.alg) {
    throw new Error(`signJwt: header alg ${header.alg} does not match the key (${key.alg})`);
  }
  const fullHeader = { ...header, kid: key.kid };
  const input = `${b64urlJson(fullHeader)}.${b64urlJson(payload)}`;
  const sig = await crypto.subtle.sign(signParams(key.privateKey), key.privateKey, enc.encode(input));
  return `${input}.${b64url(new Uint8Array(sig))}`;
}

export async function verifyJwt(token, publicKey) {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    return await crypto.subtle.verify(
      signParams(publicKey),
      publicKey,
      b64urlToBytes(parts[2]),
      enc.encode(`${parts[0]}.${parts[1]}`)
    );
  } catch {
    return false;
  }
}

export function decodeJwt(token) {
  const [h, p, s] = token.split(".");
  return {
    parts: [h, p, s],
    header: JSON.parse(dec.decode(b64urlToBytes(h))),
    payload: JSON.parse(dec.decode(b64urlToBytes(p))),
  };
}

// Flips one character in the payload, so the signature no longer matches.
export function tamper(token) {
  const [h, p, s] = token.split(".");
  const i = Math.floor(p.length / 2);
  const c = p[i] === "A" ? "B" : "A";
  return `${h}.${p.slice(0, i)}${c}${p.slice(i + 1)}.${s}`;
}

// SHA-256 thumbprint for the x5t#S256 header of a client assertion signed with
// PS256, as Microsoft documents it. Real thumbprints hash the DER-encoded
// certificate; this simulation has no certificate and hashes the key.
export async function thumbprintSha256(key) {
  return sha256B64url(key.jwk.n);
}
