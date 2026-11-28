import StatusBadge from "@/components/devices/StatusBadge";
import TerminalActions from "@/components/devices/TerminalActions";
import { fmtDateTime } from "@/lib/format";

export default function TerminalCard({ device, isAdmin, onEdit }) {
  return (
    <div className="md:hidden rounded-xl border bg-card p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{device.name}</p>
          <p className="text-sm font-mono text-muted-foreground">{device.ip ? `${device.ip}:${device.port ?? ""}` : "Sem IP"}</p>
        </div>
        <StatusBadge device={device} />
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p>Tipo: {device.model || "—"}</p>
        <p>Localização: {[device.store, device.door].filter(Boolean).join(" · ") || "—"}</p>
        {device.last_contact && <p>Último contato: {fmtDateTime(device.last_contact)}</p>}
      </div>
      {device.last_action && (
        <p className={`text-xs rounded-lg px-3 py-2 ${device.last_action_ok ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}`}>
          {device.last_action}
        </p>
      )}
      <div className="border-t pt-2"><TerminalActions device={device} isAdmin={isAdmin} onEdit={onEdit} /></div>
    </div>
  );
}