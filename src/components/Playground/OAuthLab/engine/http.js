// Helpers to show messages as they would look on the wire. Line breaks inside URLs and
// form bodies are added for readability; the viewer says so.

export function urlWithParams(base, params) {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null);
  return `${base}?\n${entries.map(([k, v], i) => `    ${i ? "&" : ""}${k}=${v}`).join("\n")}`;
}

export function formBody(params) {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v], i) => `${i ? "&" : ""}${k}=${v}`)
    .join("\n");
}

export const short = (token, n = 24) => (token.length > n + 1 ? `${token.slice(0, n)}…` : token);

export function json(obj) {
  return JSON.stringify(obj, null, 2);
}

export function request({ method = "GET", url, host, headers = {}, body }) {
  const lines = [`${method} ${url} HTTP/1.1`, `Host: ${host}`];
  for (const [k, v] of Object.entries(headers)) lines.push(`${k}: ${v}`);
  return body ? `${lines.join("\n")}\n\n${body}` : lines.join("\n");
}

export function response({ status, headers = {}, body }) {
  const lines = [`HTTP/1.1 ${status}`];
  for (const [k, v] of Object.entries(headers)) lines.push(`${k}: ${v}`);
  return body ? `${lines.join("\n")}\n\n${body}` : lines.join("\n");
}

// Pretty-prints an encoded URL value so readers can see the parts of a scope list.
export const enc = (v) => encodeURIComponent(v);
