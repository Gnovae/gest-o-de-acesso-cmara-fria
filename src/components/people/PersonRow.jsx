import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, RefreshCw, Trash2, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import PrivateImage from "@/components/PrivateImage";
import { syncPerson } from "@/lib/access-fns";
import { logAudit } from "@/lib/format";

const LABEL = { pending: "Pendente", synced: "Sincronizado", error: "Erro" };
const COLOR = {
  pending: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  synced: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  error: "bg-red-500/15 text-red-300 border-red-500/30",
};

export default function PersonRow({ person, devices, syncs, isAdmin, onEdit }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const refresh = () => qc.invalidateQueries();

  const sync = async (deviceId) => {
    setBusy(deviceId || "all");
    try {
      const r = await syncPerson({ data: { personId: person.id, deviceId } });
      if (!r.configured) toast.info("Integração não configurada: envio pendente");
      else if (r.results.some((x) => x.status !== "synced")) toast.error(r.results.find((x) => x.status !== "synced").message);
      else toast.success("Confirmado pelo equipamento");
    } catch (e) {
      toast.error(e.message || "Falha ao sincronizar");
    }
    setBusy("");
    refresh();
  };

  const toggleActive = async (v) => {
    await base44.entities.Person.update(person.id, { active: v });
    await logAudit(base44, v ? "Pessoa ativada" : "Pessoa desativada", `${person.name} (ID ${person.enrollid})`);
    refresh();
    if (person.device_ids?.length) sync();
  };

  const remove = async () => {
    await base44.entities.PersonSync.deleteMany({ person_id: person.id });
    await base44.entities.Person.delete(person.id);
    await logAudit(base44, "Pessoa excluída", `${person.name} (ID ${person.enrollid})`);
    toast.success("Pessoa excluída");
    refresh();
  };

  const devs = (person.device_ids || []).map((id) => devices.find((d) => d.id === id)).filter(Boolean);

  return (
    <div className="rounded-xl border bg-card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <PrivateImage uri={person.photo_uri} alt={person.name} className="h-14 w-14 rounded-full" />
        <div className="min-w-0">
          <p className="font-medium truncate">{person.name}</p>
          <p className="text-sm text-muted-foreground truncate">ID {person.enrollid}{person.store ? ` · ${person.store}` : ""}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {devs.length === 0 && <span className="text-xs text-muted-foreground">Sem equipamento</span>}
            {devs.map((d) => {
              const st = syncs.find((s) => s.person_id === person.id && s.device_id === d.id);
              const key = st?.status || "pending";
              return (
                <span key={d.id} className="inline-flex items-center gap-1" title={st?.message || ""}>
                  <Badge variant="outline" className={COLOR[key]}>{d.name}: {LABEL[key]}</Badge>
                  {key === "error" && (
                    <button className="text-xs text-primary underline" onClick={() => sync(d.id)} disabled={!!busy}>Tentar de novo</button>
                  )}
                </span>
              );
            })}
          </div>
          {syncs.find((s) => s.person_id === person.id && s.status === "error") && (
            <p className="mt-1 text-xs text-red-300">{syncs.find((s) => s.person_id === person.id && s.status === "error").message}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 sm:justify-end">
        <Switch checked={person.active !== false} onCheckedChange={toggleActive} title="Ativo" />
        <Button size="icon" variant="ghost" title="Sincronizar" disabled={!!busy || !devs.length} onClick={() => sync()}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
        <Button size="icon" variant="ghost" title="Editar" onClick={() => onEdit(person)}><Pencil className="h-4 w-4" /></Button>
        {isAdmin && <Button size="icon" variant="ghost" title="Excluir" onClick={() => setConfirmDel(true)}><Trash2 className="h-4 w-4" /></Button>}
      </div>
      <AlertDialog open={confirmDel} onOpenChange={setConfirmDel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {person.name}?</AlertDialogTitle>
            <AlertDialogDescription>Remove o cadastro e a referência à foto deste sistema. O cadastro no equipamento não é apagado; desative a pessoa antes para bloquear o acesso.</AlertDialogDescription>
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