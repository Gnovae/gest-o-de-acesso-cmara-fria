import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, PlugZap } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { testTerminal } from "@/lib/access-fns";
import { logAudit } from "@/lib/format";

const EMPTY = { name: "", ip: "", port: "80", username: "", password: "", model: "", store: "", door: "", sn: "", note: "" };

export default function DeviceForm({ open, onOpenChange, device }) {
  const qc = useQueryClient();
  const [f, setF] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState(null);

  useEffect(() => {
    if (!open) return;
    setTest(null);
    setF(device ? {
      name: device.name || "", ip: device.ip || "", port: String(device.port ?? 80),
      username: device.username || "", password: "", model: device.model || "",
      store: device.store || "", door: device.door || "", sn: device.sn || "", note: device.note || "",
    } : EMPTY);
  }, [open, device]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const payload = () => ({
    name: f.name.trim(), ip: f.ip.trim(), port: Number(f.port),
    username: f.username.trim(), password: f.password || device?.password || "",
    model: f.model.trim(), store: f.store.trim(), door: f.door.trim(), sn: f.sn.trim(), note: f.note.trim(),
  });

  const validate = (d) => {
    if (!d.name) return "Informe o nome do terminal";
    if (!d.ip) return "Informe o endereço IP";
    if (!Number.isInteger(d.port) || d.port < 1 || d.port > 65535) return "Informe a porta de comunicação (1 a 65535)";
    return null;
  };

  const runTest = async () => {
    const d = payload();
    const err = validate(d);
    if (err) return toast.error(err);
    setTesting(true);
    setTest(null);
    try {
      setTest(await testTerminal({ data: { deviceId: device?.id, ip: d.ip, port: d.port, username: d.username, password: f.password } }));
    } catch (e) {
      setTest({ ok: false, message: e.message || "Falha ao testar a conexão" });
    }
    setTesting(false);
  };

  const save = async (e) => {
    e.preventDefault();
    const d = payload();
    const err = validate(d);
    if (err) return toast.error(err);
    setSaving(true);
    try {
      if (d.sn) {
        const dup = await base44.entities.Device.filter({ sn: d.sn });
        if (dup.some((x) => x.id !== device?.id)) throw new Error("Já existe um terminal com este número de série");
      }
      if (device) await base44.entities.Device.update(device.id, d);
      else await base44.entities.Device.create(d);
      await logAudit(base44, device ? "Terminal alterado" : "Terminal cadastrado", d.name);
      toast.success("Terminal salvo");
      onOpenChange(false);
      qc.invalidateQueries();
    } catch (err) {
      toast.error(err.message || "Não foi possível salvar");
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{device ? "Editar terminal" : "Novo terminal"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nome do Terminal *</Label>
            <Input placeholder="Porta Escritório Principal" value={f.name} onChange={set("name")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Endereço IP *</Label>
              <Input placeholder="192.168.1.100" value={f.ip} onChange={set("ip")} />
            </div>
            <div className="space-y-1.5">
              <Label>Porta de Comunicação *</Label>
              <Input type="number" min="1" max="65535" value={f.port} onChange={set("port")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Usuário</Label>
              <Input placeholder="Opcional" value={f.username} onChange={set("username")} />
            </div>
            <div className="space-y-1.5">
              <Label>Senha</Label>
              <Input type="password" placeholder={device?.password ? "Mantida" : "Opcional"} value={f.password} onChange={set("password")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Localização</Label>
              <Input placeholder="Câmara fria 1" value={f.door} onChange={set("door")} />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo de Terminal</Label>
              <Input placeholder="Terminal Facial EVO-F100" value={f.model} onChange={set("model")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Loja/unidade</Label>
              <Input value={f.store} onChange={set("store")} />
            </div>
            <div className="space-y-1.5">
              <Label>Número de série</Label>
              <Input value={f.sn} onChange={set("sn")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Observação</Label>
            <Textarea rows={2} value={f.note} onChange={set("note")} />
          </div>
          {test && (
            <p className={`text-xs rounded-lg px-3 py-2 ${test.ok ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}`}>
              {test.message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={runTest} disabled={testing}>
              {testing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <PlugZap className="h-4 w-4 mr-2" />}Testar Conexão
            </Button>
            <Button type="submit" disabled={saving}>Salvar</Button>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}