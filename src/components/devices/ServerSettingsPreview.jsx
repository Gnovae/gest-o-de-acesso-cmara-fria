import { Check } from "lucide-react";

const HOST = "nobritech-nobriportal-backend.33gn6t.easypanel.host";

const FIELDS = [
  { label: "Req. Servidor", value: "Marcado", check: true },
  { label: "Dominio", value: "Marcado", check: true },
  { label: "Porta", value: "7792", mono: true, highlight: true },
  { label: "Heartbeat", value: "3", mono: true },
  { label: "Servidor valida", value: "Não" },
  { label: "IP", value: "Deixe em branco", muted: true },
  { label: "URL", value: HOST, mono: true, highlight: true, full: true },
];

export default function ServerSettingsPreview() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/20 p-3 sm:p-4">
      <span className="inline-flex items-center rounded-md bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">
        Rede ⇒ Servidor
      </span>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div
            key={f.label}
            className={`rounded-lg border bg-background/60 px-3 py-2 ${f.full ? "sm:col-span-2" : ""}`}
          >
            <p className="text-xs text-muted-foreground">{f.label}</p>
            <p
              className={[
                "mt-0.5 flex items-center gap-1.5 text-sm font-medium",
                f.mono ? "font-mono break-all" : "",
                f.highlight ? "text-primary" : f.muted ? "text-muted-foreground" : "text-foreground",
              ].join(" ")}
            >
              {f.check && <Check className="h-4 w-4 text-emerald-400" />}
              {f.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}