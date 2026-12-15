// Token factory shared by all flows. Claims and their order follow real Entra ID v2.0
// tokens; values come from the made-up world. Every token is genuinely signed with
// the simulated tenant's key, so the viewer can verify it.

import { signJwt, randomString } from "./crypto";
import { WORLD, OPAQUE, nowSeconds, accessTokenLifetime } from "./world";

const HEADER = { typ: "JWT", alg: "RS256" };

export async function idToken(key, { user, clientId = WORLD.spa.clientId, nonce, now = nowSeconds() }) {
  return signJwt(
    HEADER,
    {
      aud: clientId,
      iss: WORLD.issuerV2,
      iat: now,
      nbf: now,
      exp: now + 3600,
      aio: OPAQUE.aio,
      name: user.name,
      nonce,
      oid: user.oid,
      preferred_username: user.upn,
      rh: OPAQUE.rh,
      sid: OPAQUE.sid,
      sub: user.subForSpa,
      tid: WORLD.tenantId,
      uti: OPAQUE.uti,
      ver: "2.0",
    },
    key
  );
}

// Delegated access token for the Expenses API (v2.0, requestedAccessTokenVersion = 2).
export async function userAccessToken(
  key,
  { user, azp = WORLD.spa.clientId, azpacr = "0", now = nowSeconds(), lifetime = accessTokenLifetime() }
) {
  const payload = {
    aud: WORLD.api.clientId,
    iss: WORLD.issuerV2,
    iat: now,
    nbf: now,
    exp: now + lifetime,
    aio: OPAQUE.aio,
    azp,
    azpacr,
    name: user.name,
    oid: user.oid,
    preferred_username: user.upn,
    rh: OPAQUE.rh,
  };
  if (user.inGroup) payload.roles = [WORLD.api.userRole];
  Object.assign(payload, {
    scp: WORLD.api.scope,
    sid: OPAQUE.sid,
    sub: user.subForResource,
    tid: WORLD.tenantId,
    uti: OPAQUE.uti,
    ver: "2.0",
  });
  return { token: await signJwt(HEADER, payload, key), expiresIn: lifetime };
}

// App-only token: no user, permissions come from app roles granted by admin consent.
export async function appAccessToken(
  key,
  { aud, clientId, spOid, roles, azpacr = "2", now = nowSeconds(), lifetime = accessTokenLifetime() }
) {
  return {
    token: await signJwt(
      HEADER,
      {
        aud,
        iss: WORLD.issuerV2,
        iat: now,
        nbf: now,
        exp: now + lifetime,
        aio: OPAQUE.aio,
        azp: clientId,
        azpacr,
        idtyp: "app",
        oid: spOid,
        rh: OPAQUE.rh,
        roles,
        sub: spOid,
        tid: WORLD.tenantId,
        uti: OPAQUE.uti,
        ver: "2.0",
      },
      key
    ),
    expiresIn: lifetime,
  };
}

// Refresh tokens and codes are opaque to clients. These only look like Entra's.
export const opaqueRefreshToken = () => `1.AXkAHm0sj3pLD06cPSpbfh9sk${randomString(96)}`;
export const authorizationCode = () => `1.AXkAHm0sj3pLD06cPSpbfh9sk${randomString(64)}`;
