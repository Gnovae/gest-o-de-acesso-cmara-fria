import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { logAudit } from "@/lib/format";

export default function DeviceForm({ open, onOpenChange, device }) {
  const qc = useQueryClient();
  const [f, setF] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setF({ name: device?.name || "", sn: device?.sn || "", store: device?.store || "", door: device?.door || "", note: device?.note || "" });
  }, [open, device]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const sn = f.sn.trim();
    if (!f.name.trim() || !sn) return toast.error("Informe o nome e o número de série");
    setSaving(true);
    try {
      const dup = await base44.entities.Device.filter({ sn });
      if (dup.some((d) => d.id !== device?.id)) throw new Error("Já existe um equipamento com este número de série");
      const data = { name: f.name.trim(), sn, store: f.store.trim(), door: f.door.trim(), note: f.note.trim() };
      if (device) await base44.entities.Device.update(device.id, data);
      else await base44.entities.Device.create(data);
      await logAudit(base44, device ? "Equipamento alterado" : "Equipamento cadastrado", `${data.name} (${sn})`);
      toast.success("Equipamento salvo");
      onOpenChange(false);
      qc.invalidateQueries();
    } catch (err) {
      toast.error(err.message || "Não foi possível salvar");
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{device ? "Editar equipamento" : "Novo equipamento"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5"><Label>Nome da controladora</Label><Input placeholder="Câmara Fria - Loja Centro" value={f.name || ""} onChange={set("name")} /></div>
          <div className="space-y-1.5"><Label>Número de série EVO</Label><Input value={f.sn || ""} onChange={set("sn")} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Loja/unidade</Label><Input value={f.store || ""} onChange={set("store")} /></div>
            <div className="space-y-1.5"><Label>Porta/local</Label><Input value={f.door || ""} onChange={set("door")} /></div>
          </div>
          <div className="space-y-1.5"><Label>Observação (opcional)</Label><Textarea rows={2} value={f.note || ""} onChange={set("note")} /></div>
          <Button type="submit" className="w-full" disabled={saving}>Salvar</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}