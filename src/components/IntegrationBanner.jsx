import { useQuery } from "@tanstack/react-query";
import { PlugZap } from "lucide-react";
import { integrationStatus } from "@/lib/access-fns";

export default function IntegrationBanner() {
  const { data } = useQuery({ queryKey: ["integration"], queryFn: () => integrationStatus() });
  if (!data || data.configured) return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
      <PlugZap className="h-4 w-4 mt-0.5 shrink-0" />
      <p>
        <strong>Integração não configurada.</strong> Você pode cadastrar pessoas e equipamentos, mas nada será enviado ao EVO até a conexão com a bridge ser ativada.
      </p>
    </div>
  );
}