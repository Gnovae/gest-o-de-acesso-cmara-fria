import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, Loader2, Pencil, RefreshCw, Trash2, Users, Wifi, WifiOff, HelpCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { syncDevicePeople, syncDeviceTime, refreshDeviceStatus } from "@/lib/access-fns";
import { fmtDateTime, logAudit } from "@/lib/format";

export default function DeviceCard({ device, isAdmin, onEdit }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const counts = useQuery({
    queryKey: ["device-counts", device.id, device.last_action_at],
    queryFn: async () => (await base44.entities.PersonSync.aggregate({ query: { device_id: device.id }, groupBy: "status" })).rows,
  });
  const n = (s) => counts.data?.find((r) => r.status === s)?.count || 0;

  const run = async (key, fn) => {
    setBusy(key);
    try {
      const r = await fn({ data: { deviceId: device.id } });
      (r.ok ? toast.success : toast.error)(r.message);
    } catch (e) {
      toast.error(e.message || "Falha na ação");
    }
    setBusy("");
    qc.invalidateQueries();
  };

  const remove = async () => {
    await base44.entities.PersonSync.deleteMany({ device_id: device.id });
    await base44.entities.Device.delete(device.id);
    await logAudit(base44, "Equipamento excluído", `${device.name} (${device.sn})`);
    qc.invalidateQueries();
  };

  const conn = device.connected === true
    ? { icon: Wifi, text: "Conectado", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" }
    : device.connected === false
      ? { icon: WifiOff, text: "Desconectado", cls: "bg-red-500/15 text-red-300 border-red-500/30" }
      : { icon: HelpCircle, text: "Sem informação", cls: "bg-secondary text-muted-foreground" };

  return (
    <div className="rounded-xl border bg-card p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{device.name}</p>
          <p className="text-sm text-muted-foreground truncate">{[device.store, device.door].filter(Boolean).join(" · ") || "Sem loja/porta"} · SN {device.sn}</p>
        </div>
        <Badge variant="outline" className={conn.cls}><conn.icon className="h-3 w-3 mr-1" />{conn.text}</Badge>
      </div>
      <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
        {device.last_contact && <span>Último contato: {fmtDateTime(device.last_contact)}</span>}
        {counts.data?.length > 0 && <span>{n("synced")} sincronizadas · {n("pending")} pendentes · {n("error")} com erro</span>}
      </div>
      {device.note && <p className="text-xs text-muted-foreground">{device.note}</p>}
      {device.last_action && (
        <p className={`text-xs rounded-lg px-3 py-2 ${device.last_action_ok ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}`}>
          {device.last_action} · {fmtDateTime(device.last_action_at)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => run("people", syncDevicePeople)}>
          {busy === "people" ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Users className="h-4 w-4 mr-1.5" />}Sincronizar pessoas
        </Button>
        <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => run("time", syncDeviceTime)}>
          {busy === "time" ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Clock className="h-4 w-4 mr-1.5" />}Sincronizar horário
        </Button>
        <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => run("status", refreshDeviceStatus)}>
          {busy === "status" ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}Atualizar status
        </Button>
        <div className="flex-1" />
        <Button size="icon" variant="ghost" onClick={() => onEdit(device)} title="Editar"><Pencil className="h-4 w-4" /></Button>
        {isAdmin && <Button size="icon" variant="ghost" onClick={() => setConfirmDel(true)} title="Excluir"><Trash2 className="h-4 w-4" /></Button>}
      </div>
      <AlertDialog open={confirmDel} onOpenChange={setConfirmDel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {device.name}?</AlertDialogTitle>
            <AlertDialogDescription>Os acessos já registrados continuam no relatório.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}