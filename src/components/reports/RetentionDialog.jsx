import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { logAudit } from "@/lib/format";

export default function RetentionDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");

  const run = async () => {
    const iso = new Date(`${date}T00:00:00-03:00`).toISOString();
    const r = await base44.entities.AccessEvent.deleteMany({ event_time: { $lt: iso } });
    await logAudit(base44, "Exclusão por retenção", `Acessos anteriores a ${date}: ${r.deleted ?? 0} registro(s)`);
    toast.success(`${r.deleted ?? 0} registro(s) excluído(s)`);
    setOpen(false);
    qc.invalidateQueries();
  };

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}><Trash2 className="h-4 w-4 mr-1.5" />Retenção</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Excluir acessos antigos</DialogTitle>
            <DialogDescription>Apaga definitivamente os registros anteriores à data escolhida, conforme a política do cliente.</DialogDescription>
          </DialogHeader>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Button variant="destructive" disabled={!date} onClick={run}>Excluir registros</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}