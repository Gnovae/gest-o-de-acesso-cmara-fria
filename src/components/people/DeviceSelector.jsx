import { CheckCheck, DoorClosed, Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const norm = (s) => (s || "").trim().toLowerCase();

function TerminalRow({ device, checked, onToggle }) {
  const online = device.connected === true;
  return (
    <label className="flex items-center gap-3 rounded-lg border bg-background/40 px-3 py-2.5 text-sm transition-colors hover:border-primary/50">
      <Checkbox checked={checked} onCheckedChange={onToggle} />
      <span className="flex-1 min-w-0">
        <span className="block truncate font-medium">{device.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{device.door || device.store || "—"}</span>
      </span>
      <span className={`flex items-center gap-1.5 text-xs ${online ? "text-emerald-400" : "text-muted-foreground"}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-emerald-400" : "bg-muted-foreground/50"}`} />
        {online ? "Online" : "Offline"}
      </span>
    </label>
  );
}

export default function DeviceSelector({ devices, store, value, onChange }) {
  const storeKey = norm(store);
  const available = storeKey ? devices.filter((d) => norm(d.store) === storeKey) : devices;
  const selected = value || [];
  const count = available.filter((d) => selected.includes(d.id)).length;
  const groups = storeKey
    ? [{ key: storeKey, label: store.trim(), items: available }]
    : Object.values(available.reduce((acc, d) => {
        const key = norm(d.store) || "_";
        acc[key] = acc[key] || { key, label: d.store || "Sem loja/unidade", items: [] };
        acc[key].items.push(d);
        return acc;
      }, {}));

  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const selectAll = () => onChange([...new Set([...selected, ...available.map((d) => d.id)])]);
  const clear = () => onChange(selected.filter((id) => !available.some((d) => d.id === id)));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label>Porta / Equipamentos Autorizados</Label>
        <span className="text-xs text-muted-foreground">{count} de {available.length} selecionado(s)</span>
      </div>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={selectAll} disabled={!available.length}>
          <CheckCheck className="h-3.5 w-3.5 mr-1.5" />Todos
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={clear} disabled={!count}>
          <Eraser className="h-3.5 w-3.5 mr-1.5" />Limpar
        </Button>
      </div>
      {available.length === 0 && (
        <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
          <DoorClosed className="h-5 w-5 mx-auto mb-1.5" />
          {devices.length === 0
            ? "Cadastre um terminal na aba Cadastro de Terminal."
            : `Nenhum terminal cadastrado para ${store.trim() || "esta loja/unidade"}.`}
        </div>
      )}
      <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
        {groups.map((g) => (
          <div key={g.key} className="space-y-1.5">
            {!storeKey && <p className="text-xs font-medium text-muted-foreground">{g.label}</p>}
            {g.items.map((d) => (
              <TerminalRow key={d.id} device={d} checked={selected.includes(d.id)} onToggle={() => toggle(d.id)} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}