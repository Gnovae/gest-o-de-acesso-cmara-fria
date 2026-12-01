import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { bridgeConfigured, getDevice, sendCommand, testConnection, reasonText, localStamp, toBase64 } from "@/lib/evo.server";

const NOT_CONFIGURED = "Integração não configurada";

export const integrationStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async () => ({ configured: bridgeConfigured() }));

async function photoBase64(b44, uri) {
  const { signed_url } = await b44.asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 120 });
  const res = await fetch(signed_url);
  if (!res.ok) throw new Error("Não foi possível ler a foto cadastrada");
  return toBase64(await res.arrayBuffer());
}

async function saveRow(b44, personId, deviceId, patch) {
  const rows = await b44.entities.PersonSync.filter({ person_id: personId, device_id: deviceId });
  if (rows[0]) await b44.entities.PersonSync.update(rows[0].id, patch);
  else await b44.entities.PersonSync.create({ person_id: personId, device_id: deviceId, ...patch });
}

async function syncOne(b44, person, device) {
  const fail = async (status, message) => {
    await saveRow(b44, person.id, device.id, { status, message });
    return { deviceId: device.id, status, message };
  };
  if (!bridgeConfigured()) return fail("pending", NOT_CONFIGURED);
  if (!device.sn) return fail("error", "Terminal sem número de série");
  if (!person.photo_uri) return fail("error", "Cadastre uma foto facial");
  try {
    const record = await photoBase64(b44, person.photo_uri);
    const res = await sendCommand(device.sn, {
      cmd: "setuserinfo", enrollid: person.enrollid, name: person.name,
      backupnum: 50, admin: 0, enable: person.active === false ? 0 : 1, record,
    });
    if (res.result !== true) return fail("error", reasonText(res.reason));
    await saveRow(b44, person.id, device.id, { status: "synced", message: "Confirmado pelo equipamento", synced_at: new Date().toISOString() });
    return { deviceId: device.id, status: "synced", message: "Confirmado pelo equipamento" };
  } catch (e) {
    return fail("error", e.message || "Falha na comunicação com a bridge");
  }
}

export const syncPerson = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ personId: z.string().max(100), deviceId: z.string().max(100).optional() }))
  .handler(async ({ data, context }) => {
    const b44 = context.getBase44();
    const person = await b44.entities.Person.get(data.personId);
    const ids = data.deviceId ? [data.deviceId] : person.device_ids || [];
    const results = [];
    for (const id of ids.slice(0, 20)) {
      const device = await b44.entities.Device.get(id);
      results.push(await syncOne(b44, person, device));
    }
    await b44.entities.AuditLog.create({ action: "Sincronização de pessoa", detail: `${person.name} (ID ${person.enrollid}): ${results.map((r) => r.status).join(", ") || "sem equipamentos"}` });
    return { configured: bridgeConfigured(), results };
  });

export const syncDevicePeople = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ deviceId: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const b44 = context.getBase44();
    const device = await b44.entities.Device.get(data.deviceId);
    const people = await b44.entities.Person.filter({ device_ids: device.id }, { limit: 100 });
    const results = [];
    for (const p of people.items) results.push(await syncOne(b44, p, device));
    const synced = results.filter((r) => r.status === "synced").length;
    const errors = results.filter((r) => r.status === "error").length;
    const configured = bridgeConfigured();
    let message;
    if (!configured) message = NOT_CONFIGURED;
    else if (!results.length) message = "Nenhuma pessoa vinculada a este equipamento";
    else message = `${synced} sincronizada(s), ${errors} com erro`;
    const ok = configured && results.length > 0 && errors === 0;
    await b44.entities.Device.update(device.id, { last_action: `Pessoas: ${message}`, last_action_ok: ok, last_action_at: new Date().toISOString() });
    await b44.entities.AuditLog.create({ action: "Sincronizar pessoas", detail: `${device.name}: ${message}` });
    return { ok, message };
  });

export const syncDeviceTime = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ deviceId: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const b44 = context.getBase44();
    const device = await b44.entities.Device.get(data.deviceId);
    let ok = false;
    let message = NOT_CONFIGURED;
    if (bridgeConfigured()) {
      try {
        const res = await sendCommand(device.sn, { cmd: "settime", cloudtime: localStamp() });
        ok = res.result === true;
        message = ok ? "Horário atualizado e confirmado pelo equipamento" : "O equipamento não confirmou o ajuste de horário";
      } catch (e) {
        message = e.message || "Falha na comunicação com a bridge";
      }
    }
    await b44.entities.Device.update(device.id, { last_action: `Horário: ${message}`, last_action_ok: ok, last_action_at: new Date().toISOString() });
    await b44.entities.AuditLog.create({ action: "Sincronizar horário", detail: `${device.name}: ${message}` });
    return { ok, message };
  });

export const clearDeviceAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ deviceId: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const b44 = context.getBase44();
    const device = await b44.entities.Device.get(data.deviceId);
    let ok = false;
    let message = NOT_CONFIGURED;
    if (bridgeConfigured()) {
      if (!device.sn) {
        message = "Terminal sem número de série";
      } else {
        try {
          const res = await sendCommand(device.sn, { cmd: "cleanadmin" });
          ok = res.result === true;
          message = ok ? "Administradores removidos do terminal" : reasonText(res.reason);
        } catch (e) {
          message = e.message || "Falha na comunicação com a bridge";
        }
      }
    }
    await b44.entities.Device.update(device.id, { last_action: `Admin: ${message}`, last_action_ok: ok, last_action_at: new Date().toISOString() });
    await b44.entities.AuditLog.create({ action: "Apagar admin do terminal", detail: `${device.name}: ${message}` });
    return { ok, message };
  });

export const testTerminal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({
    deviceId: z.string().max(100).optional(),
    ip: z.string().min(3).max(64),
    port: z.number().int().min(1).max(65535),
    username: z.string().max(100).optional(),
    password: z.string().max(200).optional(),
  }))
  .handler(async ({ data, context }) => {
    if (!bridgeConfigured()) return { ok: false, message: NOT_CONFIGURED };
    let password = data.password || "";
    if (!password && data.deviceId) {
      const device = await context.getBase44().entities.Device.get(data.deviceId).catch(() => null);
      password = device?.password || "";
    }
    try {
      const r = await testConnection({ ip: data.ip, port: data.port, username: data.username || "", password });
      return { ok: r.result === true, message: r.message || (r.result === true ? "Conexão estabelecida com o terminal" : "Não foi possível conectar ao terminal") };
    } catch (e) {
      return { ok: false, message: e.message || "Falha na comunicação com a bridge" };
    }
  });

export const refreshDeviceStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ deviceId: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const b44 = context.getBase44();
    const device = await b44.entities.Device.get(data.deviceId);
    if (!bridgeConfigured()) {
      await b44.entities.Device.update(device.id, { last_action: `Status: ${NOT_CONFIGURED}`, last_action_ok: false, last_action_at: new Date().toISOString() });
      return { ok: false, message: NOT_CONFIGURED };
    }
    try {
      const info = await getDevice(device.sn);
      const patch = { last_action: "Status atualizado", last_action_ok: true, last_action_at: new Date().toISOString() };
      if (typeof info.connected === "boolean") patch.connected = info.connected;
      if (info.last_seen) patch.last_contact = new Date(info.last_seen).toISOString();
      if (info.model) patch.model = info.model;
      if (info.firmware) patch.firmware = info.firmware;
      await b44.entities.Device.update(device.id, patch);
      return { ok: true, message: info.connected === false ? "Equipamento desconectado" : "Status atualizado" };
    } catch (e) {
      const message = e.message || "Falha na comunicação com a bridge";
      await b44.entities.Device.update(device.id, { last_action: `Status: ${message}`, last_action_ok: false, last_action_at: new Date().toISOString() });
      return { ok: false, message };
    }
  });