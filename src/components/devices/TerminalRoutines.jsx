import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, Loader2, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { clearDeviceAdmin, syncDeviceTime } from "@/lib/access-fns";

export default function TerminalRoutines({ device }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState(false);
  const ready = Boolean(device?.sn);
  const hint = ready ? "" : "Salve o terminal com número de série para usar esta rotina";

  const run = async (kind) => {
    setBusy(kind);
    try {
      const r = kind === "admin"
        ? await clearDeviceAdmin({ data: { deviceId: device.id } })
        : await syncDeviceTime({ data: { deviceId: device.id } });
      if (r.ok) toast.success(r.message);
      else toast.error(r.message);
    } catch (e) {
      toast.error(e.message || "Falha na comunicação com a bridge");
    }
    setBusy("");
    qc.invalidateQueries();
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        title={hint || "Apagar admin do terminal"}
        disabled={!ready || !!busy}
        onClick={() => setConfirm(true)}
      >
        {busy === "admin" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserX className="h-4 w-4 mr-2" />}
        Apagar Admin
      </Button>
      <Button
        type="button"
        variant="outline"
        title={hint || "Atualizar data e hora do terminal"}
        disabled={!ready || !!busy}
        onClick={() => run("time")}
      >
        {busy === "time" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Clock className="h-4 w-4 mr-2" />}
        Atualizar Data/Hora
      </Button>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar admin de {device?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Os administradores gravados no equipamento perdem o privilégio de admin. O acesso por reconhecimento facial continua funcionando.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => run("admin")}>Apagar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}