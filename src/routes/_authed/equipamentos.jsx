import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Cpu, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import DeviceCard from "@/components/devices/DeviceCard";
import DeviceForm from "@/components/devices/DeviceForm";

export const Route = createFileRoute("/_authed/equipamentos")({
  ssr: false,
  head: () => ({ meta: [{ title: "Equipamento Facial · Acesso Câmara Fria" }] }),
  component: DevicesPage,
});

function DevicesPage() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const devices = useQuery({ queryKey: ["devices"], queryFn: async () => (await base44.entities.Device.list({ sort: "name", limit: 200 })).items });
  const openForm = (d) => { setEditing(d); setOpen(true); };

  return (
    <section className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => openForm(null)}><Plus className="h-4 w-4 mr-2" />Novo equipamento</Button>
      </div>
      {devices.data?.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          <Cpu className="h-8 w-8 mx-auto mb-3" />
          <p>Nenhuma controladora. Cadastre o equipamento facial com nome, número de série e porta.</p>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {devices.data?.map((d) => <DeviceCard key={d.id} device={d} isAdmin={user?.role === "admin"} onEdit={openForm} />)}
      </div>
      <DeviceForm open={open} onOpenChange={setOpen} device={editing} />
    </section>
  );
}