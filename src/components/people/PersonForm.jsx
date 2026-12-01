import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import PhotoPicker from "@/components/people/PhotoPicker";
import PrivateImage from "@/components/PrivateImage";
import DeviceSelector from "@/components/people/DeviceSelector";
import { syncPerson } from "@/lib/access-fns";
import { logAudit, maskCpf } from "@/lib/format";

export default function PersonForm({ open, onOpenChange, person, devices }) {
  const qc = useQueryClient();
  const [f, setF] = useState({});
  const [blob, setBlob] = useState(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setF({ name: person?.name || "", cpf: person?.cpf || "", store: person?.store || "", device_ids: person?.device_ids || [], active: person?.active !== false });
    setBlob(null);
    setPreview("");
  }, [open, person]);

  const pick = (b) => {
    setBlob(b);
    setPreview(URL.createObjectURL(b));
  };
  const stores = [...new Set(devices.map((d) => d.store).filter(Boolean))];
  const save = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return toast.error("Informe o nome completo");
    const cpfDigits = (f.cpf || "").replace(/\D/g, "");
    if (cpfDigits && cpfDigits.length !== 11) return toast.error("Informe um CPF com 11 dígitos");
    if (!blob && !person?.photo_uri) return toast.error("Adicione a foto facial");
    setSaving(true);
    try {
      let enrollid = person?.enrollid;
      if (!enrollid) {
        const last = await base44.entities.Person.list({ sort: "-enrollid", limit: 1 });
        enrollid = (last.items[0]?.enrollid || 0) + 1;
      }
      let photo_uri = person?.photo_uri;
      if (blob) {
        const up = await base44.integrations.Core.UploadPrivateFile({ file: new File([blob], "face.jpg", { type: "image/jpeg" }) });
        photo_uri = up.file_uri;
      }
      const data = { name: f.name.trim(), cpf: maskCpf(f.cpf), enrollid, store: f.store.trim(), device_ids: f.device_ids, active: f.active, photo_uri };
      const saved = person ? await base44.entities.Person.update(person.id, data) : await base44.entities.Person.create(data);
      await logAudit(base44, person ? "Pessoa alterada" : "Pessoa cadastrada", `${data.name}${data.cpf ? ` · CPF ${data.cpf}` : ""}`);
      onOpenChange(false);
      toast.success("Pessoa salva");
      if (f.device_ids.length) {
        const r = await syncPerson({ data: { personId: saved.id } });
        const bad = r.results.filter((x) => x.status !== "synced");
        if (!r.configured) toast.info("Integração não configurada: envio ao EVO pendente");
        else if (bad.length) toast.error(`Envio ao EVO: ${bad[0].message}`);
        else toast.success("Sincronizado com o EVO");
      }
    } catch (err) {
      toast.error(err.message || "Não foi possível salvar");
    } finally {
      setSaving(false);
      qc.invalidateQueries();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>{person ? "Editar pessoa" : "Nova pessoa"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          {person?.photo_uri && !preview && <PrivateImage uri={person.photo_uri} className="mx-auto h-24 w-24 rounded-2xl" />}
          <PhotoPicker previewUrl={preview} onPick={pick} />
          <div className="space-y-1.5"><Label>Nome completo</Label><Input value={f.name || ""} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="space-y-1.5">
            <Label>CPF</Label>
            <Input inputMode="numeric" placeholder="000.000.000-00" value={f.cpf || ""} onChange={(e) => setF({ ...f, cpf: maskCpf(e.target.value) })} />
          </div>
          <div className="space-y-1.5">
            <Label>Loja/unidade</Label>
            <Input list="stores" value={f.store || ""} onChange={(e) => setF({ ...f, store: e.target.value, device_ids: [] })} />
            <datalist id="stores">{stores.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <DeviceSelector
            devices={devices}
            store={f.store || ""}
            value={f.device_ids || []}
            onChange={(ids) => setF((s) => ({ ...s, device_ids: ids }))}
          />
          <div className="flex items-center justify-between rounded-lg border p-3">
            <Label>Cadastro ativo</Label>
            <Switch checked={!!f.active} onCheckedChange={(v) => setF({ ...f, active: v })} />
          </div>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Salvar
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}