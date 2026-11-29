import { secrets } from "base44:runtime";

const DEFAULT_BRIDGE_URL = "https://nobritech-nobriportal-backend.33gn6t.easypanel.host";

export function bridgeUrl() {
  return (secrets.get("BRIDGE_URL") || DEFAULT_BRIDGE_URL).replace(/\/$/, "");
}

export function bridgeConfigured() {
  return Boolean(secrets.get("BRIDGE_API_KEY"));
}

async function call(path, method = "GET", body) {
  const res = await fetch(bridgeUrl() + path, {
    method,
    headers: { Authorization: `Bearer ${secrets.get("BRIDGE_API_KEY")}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(25000),
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch { /* resposta sem JSON */ }
  if (!res.ok) throw new Error(json.error || `A bridge respondeu com erro ${res.status}`);
  return json;
}

export const getDevice = (sn) => call(`/devices/${encodeURIComponent(sn)}`);
export const sendCommand = (sn, command) => call(`/devices/${encodeURIComponent(sn)}/commands`, "POST", command);
export const testConnection = (cfg) => call("/terminals/test", "POST", cfg);

const REASONS = {
  1: "Imagem muito grande",
  5: "Rosto não identificado na imagem",
  6: "Mais de um rosto na imagem",
  7: "Largura ou altura da imagem muito grande",
  8: "Rosto muito grande na imagem",
  9: "Rosto muito pequeno na imagem",
  10: "Imagem com qualidade muito baixa",
  11: "Rosto parcial (inclinado ou coberto)",
  12: "Rosto já cadastrado",
};
export const reasonText = (r) => REASONS[r] || (r === undefined ? "O equipamento recusou o comando" : "Falha ao processar a imagem no equipamento");

export function localStamp(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).format(date);
}

export function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}