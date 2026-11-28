import StatusBadge from "@/components/devices/StatusBadge";
import TerminalActions from "@/components/devices/TerminalActions";

export default function TerminalTable({ devices, isAdmin, onEdit }) {
  return (
    <div className="hidden md:block overflow-hidden rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left text-muted-foreground">
          <tr>
            <th className="p-3 font-medium">Nome do Terminal</th>
            <th className="p-3 font-medium">Endereço IP</th>
            <th className="p-3 font-medium">Status</th>
            <th className="p-3 font-medium">Tipo</th>
            <th className="p-3 font-medium">Localização</th>
            <th className="p-3 font-medium text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          {devices.map((d) => (
            <tr key={d.id} className="border-t">
              <td className="p-3">
                <p className="font-medium">{d.name}</p>
                {d.last_action && (
                  <p className={`text-xs ${d.last_action_ok ? "text-emerald-300" : "text-red-300"}`}>{d.last_action}</p>
                )}
              </td>
              <td className="p-3 font-mono text-xs text-muted-foreground">{d.ip ? `${d.ip}:${d.port ?? ""}` : "—"}</td>
              <td className="p-3"><StatusBadge device={d} /></td>
              <td className="p-3 text-muted-foreground">{d.model || "—"}</td>
              <td className="p-3 text-muted-foreground">{[d.store, d.door].filter(Boolean).join(" · ") || "—"}</td>
              <td className="p-2">
                <div className="flex justify-end"><TerminalActions device={d} isAdmin={isAdmin} onEdit={onEdit} /></div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}