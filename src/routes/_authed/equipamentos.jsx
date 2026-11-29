import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Cpu, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import TerminalTable from "@/components/devices/TerminalTable";
import TerminalCard from "@/components/devices/TerminalCard";
import DeviceForm from "@/components/devices/DeviceForm";
import ConnectionGuide from "@/components/devices/ConnectionGuide";

export const Route = createFileRoute("/_authed/equipamentos")({
  ssr: false,
  head: () => ({ meta: [{ title: "Cadastro de Terminal · Acesso Câmara Fria" }] }),
  component: DevicesPage,
});

function DevicesPage() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const devices = useQuery({ queryKey: ["devices"], queryFn: async () => (await base44.entities.Device.list({ sort: "name", limit: 200 })).items });
  const openForm = (d) => { setEditing(d); setOpen(true); };
  const isAdmin = user?.role === "admin";

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold">Cadastro de Terminal</h2>
          <p className="text-sm text-muted-foreground">Terminais faciais instalados nas câmaras frias.</p>
        </div>
        <Button
          size="lg"
          className="w-full sm:w-auto font-semibold shadow-lg shadow-primary/25 hover:shadow-primary/40"
          onClick={() => openForm(null)}
        >
          <Plus className="h-5 w-5 mr-2" />Adicionar Novo Terminal
        </Button>
      </div>
      <ConnectionGuide />
      {devices.data?.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          <Cpu className="h-8 w-8 mx-auto mb-3" />
          <p>Nenhum terminal cadastrado. Toque em Adicionar Novo Terminal e informe nome, IP e porta.</p>
        </div>
      )}
      {devices.data?.length > 0 && (
        <>
          <TerminalTable devices={devices.data} isAdmin={isAdmin} onEdit={openForm} />
          <div className="md:hidden grid gap-3">
            {devices.data.map((d) => <TerminalCard key={d.id} device={d} isAdmin={isAdmin} onEdit={openForm} />)}
          </div>
        </>
      )}
      <DeviceForm open={open} onOpenChange={setOpen} device={editing} />
    </section>
  );
}