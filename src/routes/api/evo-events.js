import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";

function parseLocal(t) {
  const d = new Date(String(t).replace(" ", "T") + "-03:00");
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function uploadImage(b44, b64) {
  try {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const file = new File([bytes], "evento.jpg", { type: "image/jpeg" });
    const up = await b44.integrations.Core.UploadPrivateFile({ file });
    return up.file_uri;
  } catch {
    return undefined;
  }
}

export const Route = createFileRoute("/api/evo-events")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const key = secrets.get("BRIDGE_API_KEY");
        if (!key) return Response.json({ error: "Integração não configurada" }, { status: 503 });
        if (request.headers.get("authorization") !== `Bearer ${key}`) return Response.json({ error: "Não autorizado" }, { status: 401 });
        const msg = await request.json().catch(() => null);
        if (!msg || typeof msg.sn !== "string") return Response.json({ error: "Mensagem inválida" }, { status: 400 });

        const b44 = context.getBase44().asServiceRole;
        const device = (await b44.entities.Device.filter({ sn: msg.sn }))[0];
        if (!device) return Response.json({ ok: true, ignored: "Equipamento não cadastrado" });

        const now = new Date().toISOString();
        if (msg.cmd === "disconnect") {
          await b44.entities.Device.update(device.id, { connected: false });
          return Response.json({ ok: true });
        }
        const patch = { connected: true, last_contact: now };
        if (msg.cmd === "reg" && msg.devinfo) {
          if (msg.devinfo.modelname) patch.model = msg.devinfo.modelname;
          if (msg.devinfo.firmware) patch.firmware = msg.devinfo.firmware;
        }
        await b44.entities.Device.update(device.id, patch);

        let saved = 0;
        if (msg.cmd === "sendlog" && Array.isArray(msg.record)) {
          for (const r of msg.record.slice(0, 200)) {
            const eventTime = parseLocal(r.time);
            if (!eventTime) continue;
            const dedup = `${msg.sn}|${r.enrollid}|${r.time}`;
            if ((await b44.entities.AccessEvent.filter({ dedup_key: dedup }, { limit: 1 })).items.length) continue;
            const person = r.enrollid != null ? (await b44.entities.Person.filter({ enrollid: Number(r.enrollid) }, { limit: 1 })).items[0] : null;
            const image = typeof r.image === "string" && r.image.length > 200 ? await uploadImage(b44, r.image) : undefined;
            await b44.entities.AccessEvent.create({
              device_id: device.id, device_sn: msg.sn, enrollid: r.enrollid != null ? Number(r.enrollid) : undefined,
              person_id: person?.id, event_time: eventTime, store: device.store, door: device.door,
              event_code: typeof r.event === "number" ? r.event : undefined,
              verify_mode: typeof r.verifymode === "number" ? r.verifymode : undefined,
              event_image_uri: image, dedup_key: dedup,
            });
            saved++;
          }
        }
        return Response.json({ ok: true, saved });
      },
    },
  },
});