import authCodePkce from "./authCodePkce";
import refreshToken from "./refreshToken";
import onBehalfOf from "./onBehalfOf";
import bff from "./bff";
import clientCredentials from "./clientCredentials";
import workloadFederation from "./workloadFederation";
import deviceCode from "./deviceCode";

// Order tells the story: sign in, stay signed in, the safer architecture for the
// same sign-in, then an API calling further APIs (it builds on the client assertion
// the BFF introduces), machines without a user, and devices without a browser.
// A flow module default-exports an object; see authCodePkce.js as the reference:
//   id, title, subtitle, tagline, status   cards and headings
//   options[]                               switches shown above the map (values in the URL)
//   parties(opts) -> ids                    systems on the map (ids from PARTIES in engine/world)
//   layout?                                 positions on the 1000 x 560 map (default in ui/SystemMap)
//   intro {what, when, today, crypto, libraries, box? {title, text}}, setup[[name, text]]
//   compare? {title, items[]}               what differs from an earlier flow, shown below the intro
//   phases[{id, title, checkpoint {have, secured[], missing}}], checklist[{id, label}]
//   summary {achieved, protects[], doesNot}, glossary? {id: [term, text]} for flow-specific terms
//   async build(ctx, opts) -> steps[]       ctx.keys.entra signs Entra tokens; create other keys
//                                           (GitHub, client certificates) inside build
// A step: { phase, from, to, via?, kind: request|response|internal|user, channel?: front|back,
//   label, carries?, title, detail, reaction?, wire?, wireNote?, tokens?[{label, kind: jwt|opaque,
//   value, audience?, notes?, highlight?, key?, issuer?, verifyNote?}], compareTokens?,
//   widget?: pkce|pkce-verify|jwks|verify, pkceHolder? (who keeps the verifier, default "the
//   browser"), key?, issuer?, verifyToken?, holds? {party: [items]}, achieved, terms?[],
//   secures?[], outcome?: success|error, end? }
const FLOWS = [authCodePkce, refreshToken, bff, onBehalfOf, clientCredentials, workloadFederation, deviceCode];

export default FLOWS;
