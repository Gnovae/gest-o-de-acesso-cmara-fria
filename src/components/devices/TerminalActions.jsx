import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, Loader2, Pencil, RefreshCw, Trash2, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { refreshDeviceStatus, syncDevicePeople, syncDeviceTime } from "@/lib/access-fns";
import { logAudit } from "@/lib/format";

export default function TerminalActions({ device, isAdmin, onEdit }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);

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
    await logAudit(base44, "Terminal excluído", device.name);
    qc.invalidateQueries();
  };

  const icon = (key, Icon) => (busy === key ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />);

  return (
    <>
      <div className="flex items-center gap-1">
        <Button size="icon" variant="ghost" title="Sincronizar pessoas" disabled={!!busy} onClick={() => run("people", syncDevicePeople)}>
          {icon("people", Users)}
        </Button>
        <Button size="icon" variant="ghost" title="Sincronizar horário" disabled={!!busy} onClick={() => run("time", syncDeviceTime)}>
          {icon("time", Clock)}
        </Button>
        <Button size="icon" variant="ghost" title="Atualizar status" disabled={!!busy} onClick={() => run("status", refreshDeviceStatus)}>
          {icon("status", RefreshCw)}
        </Button>
        <Button size="icon" variant="ghost" title="Editar" onClick={() => onEdit(device)}><Pencil className="h-4 w-4" /></Button>
        {isAdmin && <Button size="icon" variant="ghost" title="Excluir" onClick={() => setConfirmDel(true)}><Trash2 className="h-4 w-4" /></Button>}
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
    </>
  );
}